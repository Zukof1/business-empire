const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, fakeElement } = require('./harness');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function fresh(state = {}, options) {
    const game = createGame(options);
    Object.assign(game.window.state, { portfolio: {}, ...state });
    return { game, state: game.window.state, logic: game.window.logic };
}

const shop = level => ({ id: 'retail', level, incomePerHour: 7200, lastPayout: 0 });
const taxi = (cars, dispatcher = false) => ({ fares: 0, spaces: 3, dispatcher, nextId: 9,
    cars: Array.from({ length: cars }, (_, i) => ({ id: i + 1, type: 'hatchback', km: 0, broken: false })) });
const rentals = (...homes) => ({ rent: 0, agent: false, nextId: 9, lastPayout: 0, marketMs: 0, market: {}, change: {}, homes });

// Every goal, the reward the design gives it, and the smallest state that meets it
const EVERY = [
    ['Tap 20 times', 80, { totalClicks: 19 }, { totalClicks: 20 }],
    ['Open a Retail Shop', 50, {}, { businesses: [shop(1)] }],
    ['Get a shop to level 3', 200, { businesses: [shop(2)] }, { businesses: [shop(1), shop(3)] }],
    ['Hire a shop manager', 500, {}, { managers: { retail: true } }],
    ['Own 3 shops', 1000, { businesses: [shop(1), shop(1)] }, { businesses: [shop(1), shop(1), shop(1)] }],
    ['Sell your first car', 1500, {}, { carsSold: 1 }],
    ['Open the Taxi Company', 2000, {}, { taxi: taxi(0) }],
    ['Own 2 taxis', 4000, { taxi: taxi(1) }, { taxi: taxi(2) }],
    ['Hire a dispatcher', 5000, { taxi: taxi(0) }, { taxi: taxi(0, true) }],
    ['Open Rental Properties', 20000, {}, { rentals: rentals() }],
    ['Move in your first tenant', 10000, { rentals: rentals({ id: 1, tenant: null }) },
        { rentals: rentals({ id: 1, tenant: { name: 'Sam', type: 'average' } }) }],
    ['Prestige for the first time', 0, {}, { prestigeCount: 1 }]
];

test('the first goal is to tap 20 times for $80', () => {
    const { logic } = fresh({ totalClicks: 5 });
    const goal = logic.checkGoal();
    assert.deepStrictEqual(
        [goal.number, goal.total, goal.name, goal.cash, goal.have, goal.target, goal.met],
        [1, 12, 'Tap 20 times', 80, 5, 20, false]);
});

test('every goal is met by its own condition and pays its reward', () => {
    EVERY.forEach(([name, cash, before, after], index) => {
        const base = { goalsClaimed: index, balance: 0, lifetimeEarnings: 0, businesses: [] };
        const short = fresh({ ...base, ...before });
        assert.strictEqual(short.logic.checkGoal().met, false, `${name} met too early`);

        const { state, logic } = fresh({ ...base, ...after });
        assert.strictEqual(logic.checkGoal().name, name);
        assert.strictEqual(logic.checkGoal().met, true, `${name} not met`);
        logic.claimGoal();
        assert.strictEqual(state.balance, cash, name);
        assert.strictEqual(state.lifetimeEarnings, cash, name);
        assert.strictEqual(state.goalsClaimed, index + 1, name);
    });
});

test('a second tap on Claim pays nothing more', () => {
    const { state, logic } = fresh({ totalClicks: 20, balance: 0 });
    logic.claimGoal();
    logic.claimGoal();
    assert.strictEqual(state.balance, 80);
    assert.strictEqual(state.goalsClaimed, 1);
});

test('an unfinished goal cannot be claimed', () => {
    const { state, logic } = fresh({ totalClicks: 19, balance: 0 });
    logic.claimGoal();
    assert.strictEqual(state.balance, 0);
    assert.strictEqual(logic.checkGoal().number, 1);
});

test('a goal that was met stays claimable if the thing is lost again', () => {
    const { state, logic } = fresh({ goalsClaimed: 7, taxi: taxi(2), balance: 0 });
    assert.strictEqual(logic.checkGoal().met, true);
    state.taxi.cars.pop();
    const goal = logic.checkGoal();
    assert.strictEqual(goal.met, true);
    assert.strictEqual(goal.have, goal.target);
    logic.claimGoal();
    assert.strictEqual(state.balance, 4000);
});

test('the game loop notices a goal being met while another screen is open', () => {
    const { game, state, logic } = fresh({ goalsClaimed: 6, taxi: null, activeTab: 'profile' });
    const frames = [];
    game.window.performance = { now: () => 0 };
    game.window.requestAnimationFrame = fn => frames.push(fn);
    logic.startGameLoop();
    state.taxi = taxi(0);
    frames.shift()(16);
    state.taxi = null;
    assert.strictEqual(logic.checkGoal().met, true);
});

test('the last goal pays 3 Empire Stars and then the goals are over', () => {
    const { state, logic } = fresh({ goalsClaimed: 11, prestigeCount: 1, stars: 2, balance: 0 });
    assert.strictEqual(logic.checkGoal().stars, 3);
    logic.claimGoal();
    assert.strictEqual(state.stars, 5);
    assert.strictEqual(state.balance, 0);
    assert.strictEqual(logic.checkGoal(), null);
    logic.claimGoal();
    assert.strictEqual(state.stars, 5);
});

test('selling a car is counted', () => {
    const car = { tier: 'common', name: 'Sedan', value: 1000, buyPrice: 1000, status: 'ready' };
    const { state, logic } = fresh({ dealerCars: [car], carDemand: { common: 1 } });
    logic.sellCar(0);
    assert.strictEqual(state.carsSold, 1);
});

test('prestige keeps claimed goals', () => {
    const { state, logic } = fresh({ goalsClaimed: 7, goalMet: false, lifetimeEarnings: 1_000_000 });
    logic.prestige();
    assert.strictEqual(state.goalsClaimed, 7);
});

// ---- The card on the Vault ----

function card(state = {}) {
    const made = fresh({ businesses: [], ...state }, { files: ['state.js', 'logic.js', 'ui.js'] });
    const el = { goalCard: fakeElement(), goalText: fakeElement(), goalBar: Object.assign(fakeElement(), { style: {} }) };
    made.game.window.ui.elements = el;
    made.game.window.document.getElementById = id => el[id] || null;
    return { ...made, el, ui: made.game.window.ui };
}

test('the Vault has a goal card under the tap button', () => {
    assert.ok(html.indexOf('id="workBtn"') < html.indexOf('id="goalCard"'));
    assert.ok(html.indexOf('id="goalCard"') < html.indexOf('id="startBusinessBtn"'));
});

test('the card shows the goal, its reward and its place in the list', () => {
    const { ui, el } = card({ goalsClaimed: 2, businesses: [shop(2)] });
    ui.renderGoal();
    const markup = el.goalCard.innerHTML;
    assert.match(markup, /Get a shop to level 3/);
    assert.match(markup, /Reward \$200/);
    assert.match(markup, /3 of 12/);
    assert.match(markup, /<button[^>]*disabled[^>]*>Not yet</);
    assert.strictEqual(el.goalText.innerText, '2 of 3');
    assert.strictEqual(el.goalBar.style.width, '67%');
});

test('a finished goal offers Claim', () => {
    const { ui, el } = card({ goalsClaimed: 2, businesses: [shop(3)] });
    ui.renderGoal();
    assert.match(el.goalCard.innerHTML, /<button[^>]*btn-yellow[^>]*>Claim</);
    assert.doesNotMatch(el.goalCard.innerHTML, /disabled/);
    assert.strictEqual(el.goalText.innerText, 'Done');
});

test('the card is rebuilt only when the goal changes, so a tap is never lost', () => {
    const { ui, el, state } = card({ totalClicks: 3 });
    ui.renderGoal();
    el.goalCard.innerHTML = 'untouched';
    state.totalClicks = 4;
    ui.renderGoal();
    assert.strictEqual(el.goalCard.innerHTML, 'untouched');
    assert.strictEqual(el.goalText.innerText, '4 of 20');
    state.totalClicks = 20;
    ui.renderGoal();
    assert.match(el.goalCard.innerHTML, /Claim/);
});

test('the last goal shows its star reward, and the card goes away afterwards', () => {
    const { ui, el, state } = card({ goalsClaimed: 11 });
    ui.renderGoal();
    assert.match(el.goalCard.innerHTML, /Reward 3 Empire Stars/);
    state.goalsClaimed = 12;
    ui.renderGoal();
    assert.ok(el.goalCard.classList.contains('hidden'));
});
