const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, fakeElement } = require('./harness');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);

function fresh(state = {}) {
    const game = createGame();
    Object.assign(game.window.state, { portfolio: {}, ...state });
    return { game, state: game.window.state, logic: game.window.logic };
}

// A running game that can be played forward a second at a time
function running(state = {}) {
    const made = fresh(state);
    const frames = [];
    let time = 0;
    made.game.window.performance = { now: () => 0 };
    made.game.window.requestAnimationFrame = fn => frames.push(fn);
    made.logic.startGameLoop();
    const play = seconds => {
        for (let i = 0; i < seconds; i++) frames.shift()(time += 1000);
    };
    return { ...made, play };
}

// ---- Tapping ----

test('a tap is worth $1 plus 5% of what the empire earns each second', () => {
    const { state, logic } = fresh();
    assert.strictEqual(logic.getClickValue(), 1);
    state.businesses = [{ id: 'retail', level: 10, incomePerHour: 20 * 3600, lastPayout: 0 }];
    near(logic.getClickValue(), 2);
});

test('the prestige bonus is counted once in a tap', () => {
    const { state, logic } = fresh({ prestigeCount: 10 });
    state.businesses = [{ id: 'retail', level: 10, incomePerHour: 20 * 3600, lastPayout: 0 }];
    near(logic.getClickValue(), 4);
});

// ---- Taxes ----

test('the first $100,000 is never taxed', () => {
    const { state, play } = running({ balance: 100000 });
    play(180);
    assert.strictEqual(state.balance, 100000);
    assert.strictEqual(state.logs.length, 0);
});

test('tax takes 0.5% a minute of the money above $100,000, without a pop-up', () => {
    const { game, state, play } = running({ balance: 300000 });
    const toasts = [];
    game.window.ui = { formatMoney: n => `$${n}`, showToast: m => toasts.push(m),triggerBalancePulse() {}, syncVisualsSilently() {}, renderLogs() {}, updateBusinessProgressBars() {} };
    play(60);
    assert.strictEqual(state.balance, 299000);
    assert.deepStrictEqual(toasts, []);
    assert.match(state.logs[0].msg, /Tax paid/);
});

test('the Stats card explains the tax-free amount', () => {
    assert.match(read('index.html'), /0\.5% a minute on money above \$100,000/);
});

// ---- Shares ----

test('dividends pay 0.1% every two minutes', () => {
    const { game, state, play } = running({ balance: 0, portfolio: { GOL: { shares: 1000, totalSpent: 100000 } } });
    game.run('Math.random = () => 0.5'); // prices hold still
    play(120);
    near(state.balance, 100);
});

test('a share that falls below a tenth of its starting price is sold and listed afresh', () => {
    const { game, state, logic } = fresh({ balance: 0, portfolio: { FLN: { shares: 100, totalSpent: 4000 } } });
    const prices = game.window.stockPrices;
    const trail = game.window.stockTrails.FLN;
    prices.FLN = 4.1;
    game.run('Math.random = () => 0'); // the worst possible move
    logic.updateMarketPrices();
    near(state.balance, 100 * 4.1 * 0.83);
    assert.strictEqual(state.portfolio.FLN, undefined);
    assert.strictEqual(prices.FLN, 40);
    assert.strictEqual(game.window.stockTrails.FLN, trail);
    assert.deepStrictEqual(Array.from(trail), [40]);
});

test('a falling share is no longer held up at $1', () => {
    const { game, logic } = fresh();
    const prices = game.window.stockPrices;
    prices.GOL = 10.2; // just above a tenth of $100
    game.run('Math.random = () => 0.25');
    logic.updateMarketPrices();
    near(prices.GOL, 10.2 * 0.99);
    prices.FLN = 1;
    logic.updateMarketPrices();
    assert.strictEqual(prices.FLN, 40);
});

// ---- Trading profit counts as earnings ----

test('profit from selling shares counts towards Prestige, not the whole sale', () => {
    const { game, state, logic } = fresh({ balance: 0, lifetimeEarnings: 0, portfolio: { GOL: { shares: 10, totalSpent: 1000 } } });
    game.window.stockPrices.GOL = 150;
    logic.sellStock('GOL', 'max');
    assert.strictEqual(state.balance, 1500);
    near(state.lifetimeEarnings, 500);
});

test('a loss has to be won back before profit counts again', () => {
    const { game, state, logic } = fresh({ balance: 100000, lifetimeEarnings: 0 });
    const trade = (buyAt, sellAt) => {
        game.window.stockPrices.GOL = buyAt;
        logic.buyStock('GOL', 10);
        game.window.stockPrices.GOL = sellAt;
        logic.sellStock('GOL', 'max');
    };
    trade(100, 150);
    near(state.lifetimeEarnings, 500);
    trade(150, 100);
    trade(100, 150);
    near(state.lifetimeEarnings, 500);
    trade(100, 130);
    near(state.lifetimeEarnings, 800);
});

test('a car sale counts what it made after the purchase and repairs', () => {
    const car = { tier: 'common', name: 'Sedan', value: 1000, buyPrice: 900, repairPaid: 200, status: 'ready' };
    const { state, logic } = fresh({ balance: 0, lifetimeEarnings: 0, dealerCars: [car], carDemand: { common: 1 } });
    logic.sellCar(0);
    assert.strictEqual(state.balance, 1300);
    assert.strictEqual(state.lifetimeEarnings, 200);
});

test('prestige forgets earlier trading profit and losses', () => {
    const { state, logic } = fresh({ lifetimeEarnings: 1_000_000, tradeProfit: -5000, tradeCounted: 900 });
    logic.prestige();
    assert.strictEqual(state.tradeProfit, 0);
    assert.strictEqual(state.tradeCounted, 0);
});

// ---- Dealership and rentals ----

test('car buyers can offer as little as 60%, so a quick sale can lose money', () => {
    const { game, state, logic } = fresh({ hasDealerLicense: true });
    game.run('Math.random = () => 0');
    logic.updateCarDemand(1000);
    assert.strictEqual(state.carDemand.common, 0.6);
    assert.ok(logic.getSalePrice({ tier: 'common', value: 1000 }) < 1000);
});

test('rough tenants wear a home five times as fast as average ones lose 4 points', () => {
    const { game } = fresh();
    const wear = game.run('JSON.stringify(TENANT_TYPES.map(t => [t.id, t.wear]))');
    assert.deepStrictEqual(JSON.parse(wear), [['careful', 2], ['average', 4], ['late', 4], ['rough', 20]]);
});

// ---- Screen fixes ----

test('the Prestige card lists everything that is lost, like the question does', () => {
    const game = createGame({ files: ['state.js', 'logic.js', 'ui.js'] });
    const el = {
        statRank: fakeElement(), statTotalEarnings: fakeElement(), statTotalClicks: fakeElement(),
        prestigeBtn: fakeElement(), prestigeInfo: fakeElement(), prestigeLoses: fakeElement()
    };
    game.window.ui.elements = el;
    game.window.state.lifetimeEarnings = 1_000_000;
    game.window.ui.renderProfile();
    for (const lost of ['money', 'businesses', 'managers', 'taxis', 'rental homes', 'stocks', 'cars', 'dealer license']) {
        assert.match(el.prestigeLoses.innerText, new RegExp(lost));
    }
    assert.match(el.prestigeLoses.innerText, /Lifestyle collection, stars and perks stay/);
});

test('players can pinch to zoom', () => {
    const viewport = read('index.html').match(/<meta name="viewport"[^>]*>/)[0];
    assert.doesNotMatch(viewport, /user-scalable|maximum-scale/);
});

// ---- Reduced motion ----

function background(reduced) {
    const calls = { frames: 0, draws: 0 };
    const game = createGame({ files: [] });
    const thing = () => new Proxy(function () {}, {
        get: (target, key) => key === Symbol.toPrimitive ? () => 0 : key in target ? target[key] : (target[key] = thing()),
        construct: () => thing(), apply: () => thing()
    });
    class Renderer { setSize() {} setPixelRatio() {} render() { calls.draws++; } }
    Object.assign(game.window, {
        THREE: new Proxy({ WebGLRenderer: Renderer }, {
            get: (target, key) => target[key] || function () { return thing(); }
        }),
        matchMedia: () => ({ matches: reduced }),
        requestAnimationFrame: () => calls.frames++,
        ResizeObserver: class { observe() {} }
    });
    game.window.document.getElementById = () => ({ clientWidth: 320, clientHeight: 568 });
    game.run(read('threeRender.js'));
    game.window.initThreeJS();
    return { calls, window: game.window };
}

test('with reduced motion the background is drawn once and stays still', () => {
    const { calls, window } = background(true);
    assert.deepStrictEqual(calls, { frames: 0, draws: 1 });
    assert.strictEqual(window.threeEffects, undefined);
});

test('otherwise the background keeps moving', () => {
    const { calls, window } = background(false);
    assert.strictEqual(calls.frames, 1);
    assert.ok(window.threeEffects);
});
