const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

const NOW = 1_000_000_000_000;
const BANDS = {
    poor: { km: [150000, 300000], worth: 0.6, fault: 2 },
    fair: { km: [60000, 150000], worth: 0.85, fault: 1.3 },
    good: { km: [15000, 60000], worth: 1.1, fault: 0.7 },
    new: { km: [500, 15000], worth: 1.5, fault: 0 }
};

function dealer(state = {}) {
    const game = createGame();
    Object.assign(game.window.state, {
        balance: 1_000_000, hasDealerLicense: true, auctionCars: [], dealerCars: [], garageSlots: 3,
        portfolio: {}, businesses: [], ...state
    });
    return { game, state: game.window.state, logic: game.window.logic };
}

// The dice give these numbers in turn, then 0.5
const dice = (game, rolls) => game.run(`window.rolls = ${JSON.stringify(rolls)};
    Math.random = () => (window.rolls.length ? window.rolls.shift() : 0.5)`);

test('condition follows the 25 / 35 / 30 / 10 odds', () => {
    const { logic } = dealer();
    assert.deepStrictEqual(
        [0, 0.249, 0.251, 0.599, 0.601, 0.899, 0.901, 0.999].map(roll => logic.pickCondition(roll).id),
        ['poor', 'poor', 'fair', 'fair', 'good', 'good', 'new', 'new']
    );
});

test('every auction car has a condition, a matching odometer and a price to suit', () => {
    const { logic, state } = dealer();
    const ranges = { common: [500, 1200], rare: [3000, 8000], classic: [20000, 50000] };
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
        logic.browseAuctions(NOW + i * 30000);
        for (const car of state.auctionCars) {
            const band = BANDS[car.condition];
            assert.ok(band, `no condition: ${car.condition}`);
            seen.add(car.condition);
            const [low, high] = ranges[car.tier];
            assert.ok(car.km >= band.km[0] && car.km <= band.km[1] && car.km % 100 === 0, `${car.condition} ${car.km}`);
            assert.ok(car.value >= Math.round(low * band.worth) && car.value <= Math.round(high * band.worth),
                `${car.tier} ${car.condition} ${car.value}`);
            assert.strictEqual(car.price, car.value);
        }
    }
    assert.strictEqual(seen.size, 4);
});

test('the same car is cheaper in poor condition and dearer when almost new', () => {
    const { game, logic } = dealer();
    const common = logic.pickCarTier(0);
    const priced = conditionRoll => {
        dice(game, [conditionRoll, 0.4286]); // condition, then a base price of 800
        return logic.rollCar(common).value;
    };
    assert.deepStrictEqual([0, 0.3, 0.7, 0.95].map(priced), [480, 680, 880, 1200]);
});

test('worse cars hide faults more often, and almost new cars never do', () => {
    const { game, logic } = dealer();
    const rare = logic.pickCarTier(0.8); // 25% fault chance
    const faulty = (conditionRoll, faultRoll) => {
        dice(game, [conditionRoll, 0.5, 0.5, 0.5, 0.5, faultRoll]); // condition, price, odometer, model, id, fault
        return logic.rollCar(rare).hasHiddenFault;
    };
    for (const [roll, chance] of [[0, 0.5], [0.3, 0.325], [0.7, 0.175]]) {
        assert.strictEqual(faulty(roll, chance - 0.001), true, `under ${chance}`);
        assert.strictEqual(faulty(roll, chance + 0.001), false, `over ${chance}`);
    }
    assert.strictEqual(faulty(0.95, 0), false);
});

test('an almost new car needs no inspection and none is charged', () => {
    const { logic, state } = dealer({ auctionCars: [
        { tier: 'common', name: '2018 Sedan', condition: 'new', km: 800, value: 1200, price: 1200, inspected: false }
    ] });
    logic.inspectCar(0);
    assert.strictEqual(state.balance, 1_000_000);
});

test('a bought car keeps its condition and odometer', () => {
    const { logic, state } = dealer();
    logic.browseAuctions(NOW);
    const listed = { ...state.auctionCars[0] };
    assert.ok(listed.condition && listed.km > 0);
    logic.buyAuction(0);
    assert.deepStrictEqual([state.dealerCars[0].condition, state.dealerCars[0].km], [listed.condition, listed.km]);
});

test('cars from before conditions existed keep their price and have none', () => {
    const { logic } = dealer();
    const old = { tier: 'common', name: '2005 Truck', value: 1000, buyPrice: 1000, status: 'ready' };
    assert.strictEqual(logic.getCondition(old), null);
    assert.strictEqual(logic.getSalePrice(old), 1300);
});

test('the daily deal car is good or almost new, priced to match', () => {
    for (const roll of [0, 0.3, 0.6, 0.99]) {
        const { game, logic, state } = dealer();
        game.run(`Math.random = () => ${roll}`);
        const offer = (logic.checkDaily(), logic.getDealOffer());
        assert.ok(['good', 'new'].includes(offer.condition), offer.condition);
        assert.ok(offer.km <= BANDS[offer.condition].km[1]);
        logic.buyDeal();
        assert.deepStrictEqual([state.dealerCars[0].condition, state.dealerCars[0].km, state.dealerCars[0].value],
            [offer.condition, offer.km, offer.usual]);
    }
});
