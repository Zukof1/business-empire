const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

const FILES = ['state.js', 'logic.js', 'daily.js'];
const HOUR = 3600 * 1000;
const NOW = 1_000_000_000_000;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);

function fresh(state = {}) {
    const game = createGame({ files: FILES });
    Object.assign(game.window.state, { portfolio: {}, businesses: [], balance: 0, ...state });
    return { game, state: game.window.state, logic: game.window.logic };
}

const shop = (extra = {}) => ({ id: 'retail', level: 10, incomePerHour: 20 * 3600, lastPayout: NOW, ...extra });
const owned = (...ids) => Object.fromEntries(ids.map(id => [id, 1]));
const STYLE = owned('wardrobe', 'watch', 'diamond-watch');
const HOMES = owned('apartment', 'beach-house', 'mansion');
const TOYS = owned('sports-car', 'yacht', 'jet');
const LIVING = owned('getaway', 'party', 'world-tour');

// ---- Lifestyle sets ----

test('a set counts only when every item in the group is owned', () => {
    assert.ok(!fresh({ lifestyle: owned('wardrobe', 'watch') }).logic.hasLifestyleSet('Style'));
    assert.ok(fresh({ lifestyle: STYLE }).logic.hasLifestyleSet('Style'));
});

test('the Style set makes taps earn 25% more', () => {
    const state = { businesses: [shop()] };
    near(fresh(state).logic.getClickValue(), 2);
    near(fresh({ ...state, lifestyle: STYLE }).logic.getClickValue(), 2.5);
});

test('the Experiences set adds 2% income', () => {
    near(fresh({ lifestyle: LIVING }).logic.getPrestigeMultiplier(), 1.02);
});

test('the Homes set adds 5% rent', () => {
    const home = { type: 'studio', condition: 100, rentLevel: 'fair' };
    near(fresh({ lifestyle: HOMES }).logic.getRentFor(home, 'average'), 63);
});

test('the Toys set adds 5 points to the away speed, on top of the perk', () => {
    near(fresh({ lifestyle: TOYS }).logic.getAwayRate(), 0.30);
    near(fresh({ lifestyle: TOYS, perks: { nightManager: 2 } }).logic.getAwayRate(), 0.55);
});

// ---- Achievements ----

const car = i => ({ id: i, type: 'luxury', km: 0, broken: false });
const let_ = i => ({ id: i, type: i === 1 ? 'villa' : 'studio', tenant: { name: 'Sam', type: 'average' } });

// For each badge: a state just short of it, and the smallest state that earns it
const EVERY = {
    shops: [{ businesses: [shop(), shop(), shop({ level: 9 })] }, { businesses: [shop(), shop(), shop()] }],
    fleet: [{ taxi: { cars: [1, 2, 3, 4, 5].map(car) } }, { taxi: { cars: [1, 2, 3, 4, 5, 6].map(car) } }],
    luxury: [{ taxi: { cars: [1, 2].map(car) } }, { taxi: { cars: [1, 2, 3].map(car) } }],
    classic: [{}, { classicsSold: 1 }],
    hotSale: [{}, { hotSales: 1 }],
    villa: [{ rentals: { homes: [let_(2)] } }, { rentals: { homes: [let_(1)] } }],
    allLet: [{ rentals: { homes: [1, 2, 3].map(let_) } }, { rentals: { homes: [1, 2, 3, 4].map(let_) } }],
    helpers: [{ managers: { retail: true }, taxi: { cars: [], dispatcher: true }, rentals: { homes: [], agent: false } },
        { managers: { retail: true }, taxi: { cars: [], dispatcher: true }, rentals: { homes: [], agent: true } }],
    tenMillion: [{ lifetimeEarnings: 9_999_999 }, { lifetimeEarnings: 4_000_000, pastEarnings: 6_000_000 }],
    hundredMillion: [{ lifetimeEarnings: 99_999_999 }, { pastEarnings: 100_000_000 }],
    prestiges: [{ prestigeCount: 4 }, { prestigeCount: 5 }],
    oneSet: [{ lifestyle: owned('wardrobe') }, { lifestyle: STYLE }],
    allSets: [{ lifestyle: { ...STYLE, ...HOMES, ...TOYS } }, { lifestyle: { ...STYLE, ...HOMES, ...TOYS, ...LIVING } }],
    streak: [{ daily: { best: 6 } }, { daily: { best: 7 } }],
    taps: [{ allTaps: 9999 }, { allTaps: 10000 }],
    shares: [{ shareProfit: 99999 }, { shareProfit: 100000 }]
};

const badge = (logic, id) => logic.getBadges().find(b => b.id === id);

test('there are 16 achievements, each earned by its own condition', () => {
    const { logic } = fresh();
    assert.deepStrictEqual(Array.from(logic.getBadges(), b => b.id), Object.keys(EVERY));
    for (const [id, [short, enough]] of Object.entries(EVERY)) {
        const before = fresh(short);
        before.logic.checkBadges();
        assert.strictEqual(badge(before.logic, id).met, false, `${id} met too early`);
        const after = fresh(enough);
        after.logic.checkBadges();
        assert.strictEqual(badge(after.logic, id).met, true, `${id} not met`);
    }
});

test('each pays 1 Empire Star, once', () => {
    const { logic, state } = fresh({ prestigeCount: 5, stars: 3 });
    logic.checkBadges();
    logic.claimBadge('prestiges');
    logic.claimBadge('prestiges');
    logic.claimBadge('villa');
    assert.strictEqual(state.stars, 4);
    assert.strictEqual(badge(logic, 'prestiges').claimed, true);
});

test('an achievement stays earned when the thing is lost again', () => {
    const { logic, state } = fresh({ rentals: { homes: [let_(1)] } });
    logic.checkBadges();
    state.rentals = null;
    logic.checkBadges();
    logic.claimBadge('villa');
    assert.strictEqual(logic.getStars(), 1);
});

test('taps are counted across Prestiges, starting from an older save\'s count', () => {
    const { logic, state } = fresh({ totalClicks: 50, lifetimeEarnings: 1_000_000 });
    logic.doWork({});
    assert.strictEqual(state.allTaps, 51);
    logic.prestige();
    logic.doWork({});
    assert.strictEqual(state.allTaps, 52);
});

test('classic sales, sales at 120% demand and share profit are recorded', () => {
    const ready = tier => ({ tier, name: tier, value: 1000, buyPrice: 1000, status: 'ready' });
    const { game, logic, state } = fresh({ balance: 1000, carDemand: { classic: 1, common: 1.2 },
        dealerCars: [ready('classic'), ready('common')] });
    logic.sellCar(0);
    assert.deepStrictEqual([state.classicsSold, state.hotSales || 0], [1, 0]);
    logic.sellCar(0);
    assert.deepStrictEqual([state.classicsSold, state.hotSales], [1, 1]);
    game.window.stockPrices.GOL = 100;
    logic.buyStock('GOL', 10);
    game.window.stockPrices.GOL = 90;
    logic.sellStock('GOL', 5);
    game.window.stockPrices.GOL = 130;
    logic.sellStock('GOL', 5);
    near(state.shareProfit, 100);
});

test('prestige keeps achievements and starts the share profit again', () => {
    const { logic, state } = fresh({ lifetimeEarnings: 1_000_000, badges: { villa: 'claimed' }, shareProfit: 500,
        classicsSold: 2 });
    logic.prestige();
    assert.strictEqual(state.badges.villa, 'claimed');
    assert.strictEqual(state.classicsSold, 2);
    assert.strictEqual(state.shareProfit, 0);
});

test('the game loop notices achievements', () => {
    const { game, logic, state } = fresh({ prestigeCount: 5 });
    const frames = [];
    game.window.performance = { now: () => 0 };
    game.window.requestAnimationFrame = fn => frames.push(fn);
    logic.startGameLoop();
    frames.shift()(16);
    assert.strictEqual(state.badges.prestiges, 'met');
});
