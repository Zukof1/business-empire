const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

const FILES = ['state.js', 'logic.js', 'daily.js'];
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);
// Midday, so that adding whole days never crosses a clock change into another date
const day = (n, hour = 12) => new Date(2026, 10, n, hour).getTime();

const shop = (extra = {}) => ({ id: 'retail', level: 1, incomePerHour: 20 * 3600, lastPayout: 0, accumulated: 0, ...extra });
const taxi = (cars = 1, extra = {}) => ({ fares: 0, spaces: 3, dispatcher: false, nextId: 9, ...extra,
    cars: Array.from({ length: cars }, (_, i) => ({ id: i + 1, type: 'hatchback', km: 0, broken: false })) });
const home = (extra = {}) => ({ id: 1, type: 'studio', condition: 100, rentLevel: 'fair', tenant: null, late: false,
    minuteMs: 0, applicants: null, waitUntil: null, ...extra });
const rentals = (homes = [home()], extra = {}) => ({ rent: 0, agent: false, nextId: 9, lastPayout: Date.now(), marketMs: 0,
    market: { studio: 100, house: 100, villa: 100 }, change: {}, homes, ...extra });

// A game whose clock can be moved
function fresh(state = {}, { now = day(10) } = {}) {
    const game = createGame({ files: FILES });
    game.run('globalThis.realNow = Date.now');
    const clock = time => { game.window.testNow = time; game.run('Date.now = () => window.testNow'); };
    clock(now);
    Object.assign(game.window.state, { portfolio: {}, businesses: [shop()], balance: 0, lifetimeEarnings: 0, ...state });
    return { game, clock, state: game.window.state, logic: game.window.logic };
}

// Gives today exactly these tasks
function withTasks(made, ...ids) {
    const daily = made.logic.checkDaily();
    daily.tasks = ids.map(id => made.logic.makeTask(id));
    return daily;
}
const ids = daily => Array.from(daily.tasks, t => t.id);

// ---- Drawing the tasks ----

test('there is nothing daily until the player owns a business', () => {
    const { logic, state } = fresh({ businesses: [] });
    assert.strictEqual(logic.checkDaily(), null);
    assert.ok(!state.daily);
});

test('three different tasks are drawn, and only ones the player can do', () => {
    const { game, logic, state } = fresh();
    const possible = ['tap', 'collect', 'upgrade', 'shareProfit', 'earn'];
    for (let i = 0; i < 40; i++) {
        state.daily = null;
        game.run(`Math.random = () => ${(i % 20) / 20}`);
        const drawn = ids(logic.checkDaily());
        assert.strictEqual(new Set(drawn).size, 3);
        drawn.forEach(id => assert.ok(possible.includes(id), id));
    }
});

test('each task needs the thing it is about', () => {
    const can = (state, id) => fresh({ businesses: [], ...state }).logic.canDoTask(id);
    assert.ok(can({ businesses: [shop()] }, 'collect'));
    assert.ok(!can({ businesses: [shop()], managers: { retail: true } }, 'collect'));
    assert.ok(can({ taxi: taxi(1) }, 'collect'));
    assert.ok(!can({ taxi: taxi(1, { dispatcher: true }) }, 'collect'));
    assert.ok(can({ rentals: rentals() }, 'collect'));
    assert.ok(!can({ rentals: rentals([home()], { agent: true }) }, 'collect'));
    assert.ok(can({ businesses: [shop({ level: 9 })] }, 'upgrade'));
    assert.ok(!can({ businesses: [shop({ level: 10 })] }, 'upgrade'));
    assert.ok(can({ hasDealerLicense: true }, 'carSale'));
    assert.ok(!can({}, 'carSale'));
    assert.ok(can({ taxi: taxi(1) }, 'taxiRepair'));
    assert.ok(!can({ taxi: taxi(0) }, 'taxiRepair'));
    assert.ok(can({ rentals: rentals() }, 'moveIn'));
    assert.ok(!can({ rentals: rentals([]) }, 'moveIn'));
    assert.ok(can({ businesses: [shop()] }, 'earn'));
    assert.ok(!can({ hasDealerLicense: true }, 'earn'));
});

test('the same day keeps its tasks, also after a reload', () => {
    const { game, logic } = fresh();
    const first = JSON.stringify(logic.checkDaily().tasks);
    assert.strictEqual(JSON.stringify(game.saved().daily.tasks), first);
    const next = createGame({ storage: game.storage, files: FILES });
    next.window.loadGame();
    assert.strictEqual(JSON.stringify(next.window.logic.checkDaily(day(10, 23)).tasks), first);
});

test('a new day brings new, unclaimed tasks', () => {
    const made = fresh();
    withTasks(made, 'tap').tasks[0].claimed = true;
    made.clock(day(11, 0));
    const daily = made.logic.checkDaily();
    assert.strictEqual(daily.day, made.logic.today(day(11)));
    assert.ok(daily.tasks.every(t => !t.claimed && t.progress === 0));
});

test('setting the clock back unlocks nothing', () => {
    const made = fresh();
    const daily = withTasks(made, 'tap');
    daily.tasks[0].claimed = true;
    made.clock(day(8));
    assert.strictEqual(made.logic.checkDaily(), daily);
    assert.strictEqual(daily.tasks[0].claimed, true);
    assert.strictEqual(daily.day, made.logic.today(day(10)));
});

test('a task that can no longer be done is swapped, unless already claimed or met', () => {
    const made = fresh();
    const daily = withTasks(made, 'collect', 'upgrade', 'tap');
    daily.tasks[1].claimed = true;
    made.state.managers = { retail: true };
    made.state.businesses = [shop({ level: 10 })];
    made.logic.checkDaily();
    assert.ok(!ids(daily).includes('collect'));
    assert.strictEqual(daily.tasks[1].id, 'upgrade');
    assert.strictEqual(daily.tasks[2].id, 'tap');
    assert.strictEqual(new Set(ids(daily)).size, 3);
});

// ---- Progress ----

test('tapping, collecting and upgrading are counted', () => {
    const made = fresh({ balance: 1000 });
    const daily = withTasks(made, 'tap', 'collect', 'upgrade');
    made.logic.doWork({});
    made.state.businesses[0].accumulated = 5;
    made.logic.collectIncomeByIndex(0);
    made.state.businesses[0].accumulated = 5;
    made.logic.collectIncome('retail');
    made.state.businesses[0].accumulated = 5;
    made.logic.collectAllIncome();
    made.logic.upgradeBusiness(0);
    assert.deepStrictEqual(Array.from(daily.tasks, t => t.progress), [1, 3, 1]);
});

test('fares and rent count as collecting', () => {
    const made = fresh({ taxi: taxi(1, { fares: 5 }), rentals: rentals([home()], { rent: 5 }) });
    const daily = withTasks(made, 'collect');
    made.logic.collectFares();
    made.logic.collectRent();
    assert.strictEqual(daily.tasks[0].progress, 2);
});

test('car sales, taxi repairs, new tenants and share profits are counted', () => {
    const made = fresh({ balance: 100000, taxi: taxi(1), hasDealerLicense: true,
        rentals: rentals([home({ applicants: [{ name: 'Sam', type: 'average' }] })]),
        dealerCars: [{ tier: 'common', name: 'Sedan', value: 1000, buyPrice: 1000, status: 'ready' }] });
    const daily = withTasks(made, 'carSale', 'taxiRepair', 'moveIn', 'shareProfit');
    made.logic.sellCar(0);
    made.state.taxi.cars[0].broken = true;
    made.logic.repairTaxi(1);
    made.logic.chooseTenant(1, 0);
    made.game.window.stockPrices.GOL = 100;
    made.logic.buyStock('GOL', 2);
    made.logic.sellStock('GOL', 1); // no profit
    assert.strictEqual(daily.tasks[3].progress, 0);
    made.game.window.stockPrices.GOL = 120;
    made.logic.sellStock('GOL', 1);
    assert.deepStrictEqual(Array.from(daily.tasks, t => t.progress), [1, 1, 1, 1]);
});

test('a tap just after midnight counts for the new day', () => {
    const made = fresh();
    withTasks(made, 'tap').tasks[0].progress = 99;
    made.clock(day(11, 0));
    made.logic.doWork({});
    const task = made.state.daily.tasks.find(t => t.id === 'tap');
    assert.ok(!task || task.progress === 1);
});

test('the earning task asks for ten minutes of income, and Prestige does not undo it', () => {
    const made = fresh({ lifetimeEarnings: 999_999 });
    const daily = withTasks(made, 'earn');
    assert.strictEqual(daily.tasks[0].target, 12000);
    made.logic.addMoney(9000);
    assert.strictEqual(made.logic.getTaskProgress(daily.tasks[0]).have, 9000);
    made.logic.prestige();
    assert.strictEqual(made.logic.getTaskProgress(daily.tasks[0]).have, 9000);
    made.logic.addMoney(3000);
    assert.strictEqual(made.logic.getTaskProgress(daily.tasks[0]).met, true);
});

test('money earned while away does not count towards the earning task', () => {
    const made = fresh();
    const daily = withTasks(made, 'earn');
    made.state.away = { amount: 50000, ms: 1000 };
    made.logic.collectAway();
    assert.strictEqual(made.logic.getTaskProgress(daily.tasks[0]).have, 0);
});

// ---- Rewards and streak ----

test('a task pays three minutes of earnings, at least $200, once', () => {
    const made = fresh();
    const daily = withTasks(made, 'tap', 'collect', 'upgrade');
    assert.strictEqual(made.logic.getTaskReward(), 3600);
    made.state.businesses = [shop({ incomePerHour: 3600 })];
    assert.strictEqual(made.logic.getTaskReward(), 200);
    daily.tasks[0].progress = 100;
    made.logic.claimTask(0);
    made.logic.claimTask(0);
    assert.strictEqual(made.state.balance, 200);
    made.logic.claimTask(1); // not met
    assert.strictEqual(made.state.balance, 200);
});

function finishDay(made) {
    const daily = withTasks(made, 'tap', 'upgrade');
    daily.tasks.forEach((task, i) => { task.progress = task.target; made.logic.claimTask(i); });
}

test('claiming every task adds one day to the streak, and every 7th pays 2 stars', () => {
    const made = fresh();
    const stars = [];
    for (let n = 1; n <= 14; n++) {
        made.clock(day(n));
        finishDay(made);
        assert.strictEqual(made.logic.getStreak(), n);
        stars.push(made.logic.getStars());
    }
    assert.deepStrictEqual(stars, [0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 4]);
    assert.strictEqual(made.state.daily.best, 14);
});

test('a missed day starts the streak again', () => {
    const made = fresh({}, { now: day(1) });
    finishDay(made);
    made.clock(day(2));
    assert.strictEqual(made.logic.getStreak(), 1); // still alive today
    made.clock(day(3));
    assert.strictEqual(made.logic.getStreak(), 0);
    finishDay(made);
    assert.strictEqual(made.logic.getStreak(), 1);
});

test('the day cannot be counted twice by setting the clock back', () => {
    const made = fresh({}, { now: day(5) });
    finishDay(made);
    made.clock(day(4));
    made.logic.checkDaily();
    made.logic.claimTask(0);
    assert.strictEqual(made.state.daily.streak, 1);
    assert.strictEqual(made.state.balance, 7200);
});

// ---- The deal ----

function dealFor(state) {
    const made = fresh({ businesses: [shop()], balance: 10_000_000, ...state });
    return { ...made, daily: made.logic.checkDaily() };
}

test('there is no deal with only a shop, and one appears once a deal business is owned', () => {
    const { logic, state, daily } = dealFor({});
    assert.strictEqual(logic.getDealOffer(), null);
    state.taxi = taxi(0);
    logic.checkDaily();
    assert.strictEqual(daily.deal.kind, 'taxi');
});

test('a car deal is a rare or classic car at 25% off, with no hidden fault', () => {
    for (const roll of [0, 0.5, 0.95]) {
        const made = fresh({ hasDealerLicense: true, balance: 10_000_000, dealerCars: [] });
        made.game.run(`Math.random = () => ${roll}`);
        const offer = (made.logic.checkDaily(), made.logic.getDealOffer());
        assert.strictEqual(offer.kind, 'car');
        assert.strictEqual(offer.price, Math.round(offer.usual * 0.75));
        made.logic.buyDeal();
        const car = made.state.dealerCars[0];
        assert.ok(['rare', 'classic'].includes(car.tier));
        assert.deepStrictEqual([car.value, car.buyPrice, car.status, car.hasHiddenFault],
            [offer.usual, offer.price, 'restoring', false]);
        assert.strictEqual(made.state.balance, 10_000_000 - offer.price);
    }
});

test('a car deal is made whatever the dice say, one roll at a time', () => {
    const made = fresh({ hasDealerLicense: true });
    made.game.run('window.rolls = [0, 0, 0.9, 0.1]; Math.random = () => (window.rolls.length ? window.rolls.shift() : 0.5)');
    assert.ok(['rare', 'classic'].includes(made.logic.makeDeal().tier));
});

test('a taxi deal takes 25% off and a home deal 20% off today\'s price', () => {
    const cab = dealFor({ taxi: taxi(0) });
    const cabOffer = cab.logic.getDealOffer();
    assert.strictEqual(cabOffer.price, Math.round(cabOffer.usual * 0.75));
    cab.logic.buyDeal();
    assert.strictEqual(cab.state.taxi.cars.length, 1);
    assert.strictEqual(cab.state.balance, 10_000_000 - cabOffer.price);

    const let_ = dealFor({ rentals: rentals([]) });
    let_.state.rentals.market = { studio: 120, house: 120, villa: 120 };
    const offer = let_.logic.getDealOffer();
    assert.strictEqual(offer.price, Math.round(offer.usual * 0.8));
    assert.strictEqual(offer.usual, let_.logic.getHomePrice(let_.daily.deal.type));
    let_.logic.buyDeal();
    assert.strictEqual(let_.state.rentals.homes.length, 1);
    assert.ok(let_.state.rentals.homes[0].applicants.length > 0);
    assert.strictEqual(let_.state.balance, 10_000_000 - offer.price);
});

test('the deal is sold once a day, even after a reload', () => {
    const { game, logic, state } = dealFor({ taxi: taxi(0) });
    logic.buyDeal();
    logic.buyDeal();
    assert.strictEqual(state.taxi.cars.length, 1);
    assert.strictEqual(logic.getDealOffer().blocked, 'Bought today');
    const next = createGame({ storage: game.storage, files: FILES });
    next.window.loadGame();
    assert.strictEqual(next.window.state.daily.dealBought, true);
});

test('a deal waits while there is no room or not enough money', () => {
    const full = dealFor({ taxi: taxi(3) });
    assert.strictEqual(full.logic.getDealOffer().blocked, 'Fleet full');
    full.logic.buyDeal();
    assert.strictEqual(full.state.taxi.cars.length, 3);

    const garage = dealFor({ hasDealerLicense: true, garageSlots: 1, dealerCars: [{ tier: 'common', name: 'x' }] });
    assert.strictEqual(garage.logic.getDealOffer().blocked, 'Garage full');

    const homes = dealFor({ rentals: rentals([home({ id: 1 }), home({ id: 2 }), home({ id: 3 }), home({ id: 4 })]) });
    assert.strictEqual(homes.logic.getDealOffer().blocked, 'No room for another home');

    const poor = dealFor({ taxi: taxi(0), balance: 0 });
    poor.logic.buyDeal();
    assert.strictEqual(poor.state.taxi.cars.length, 0);
    assert.strictEqual(poor.daily.dealBought, false);
});

test('the deal changes with the day, and an unsold one follows the businesses owned', () => {
    const made = dealFor({ taxi: taxi(0) });
    made.logic.buyDeal();
    made.clock(day(11));
    made.logic.checkDaily();
    assert.strictEqual(made.state.daily.dealBought, false);
    assert.strictEqual(made.state.daily.deal.kind, 'taxi');
    made.state.taxi = null;
    made.state.rentals = rentals([]);
    made.logic.checkDaily();
    assert.strictEqual(made.state.daily.deal.kind, 'home');
});

test('prestige keeps the streak and today\'s bought deal', () => {
    const made = dealFor({ taxi: taxi(0), lifetimeEarnings: 1_000_000 });
    finishDay(made);
    made.logic.buyDeal();
    made.logic.prestige();
    assert.strictEqual(made.state.daily.streak, 1);
    assert.strictEqual(made.state.daily.dealBought, true);
});

test('the game loop draws the day\'s tasks', () => {
    const made = fresh();
    const frames = [];
    made.game.window.performance = { now: () => 0 };
    made.game.window.requestAnimationFrame = fn => frames.push(fn);
    made.logic.startGameLoop();
    frames.shift()(16);
    assert.strictEqual(made.state.daily.tasks.length, 3);
    near(made.state.daily.day, made.logic.today(day(10)));
});
