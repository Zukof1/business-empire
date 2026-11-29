const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

function dealer(state = {}) {
    const game = createGame();
    Object.assign(game.window.state, {
        balance: 100000, hasDealerLicense: true, auctionCars: [], dealerCars: [], garageSlots: 2,
        carDemand: { common: 1, rare: 1, classic: 1 }, portfolio: {}, businesses: [], logs: [],
        lifetimeEarnings: 0, ...state
    });
    game.run('Math.random = () => 0.5'); // a fair common car with no fault
    return { game, state: game.window.state, logic: game.window.logic };
}

// A dealership whose first slot has a manager
function managed(state = {}) {
    const made = dealer(state);
    made.logic.hireSlotManager(0);
    return made;
}

const later = ms => Date.now() + ms;
const own = (extra = {}) => ({ tier: 'common', name: '2005 Truck', value: 1000, buyPrice: 1000, status: 'ready', ...extra });
// A car the manager of slot 0 bought and has restored
const theirs = (extra = {}) => own({ slot: 0, byManager: true, ...extra });

test('cars from an older save are each given their own slot', () => {
    const { logic, state } = dealer({ dealerCars: [own({ name: 'A' }), own({ name: 'B' })] });
    logic.assignSlots();
    assert.deepStrictEqual(Array.from(state.dealerCars, c => [c.name, c.slot]), [['A', 0], ['B', 1]]);
    assert.strictEqual(logic.getCarInSlot(1).name, 'B');
});

test('a car stays in its slot when another is sold', () => {
    const { logic } = dealer({ dealerCars: [own({ name: 'A' }), own({ name: 'B' })] });
    logic.assignSlots();
    logic.sellCar(0);
    assert.strictEqual(logic.getCarInSlot(0), null);
    assert.strictEqual(logic.getCarInSlot(1).name, 'B');
    assert.strictEqual(logic.getFreeSlot(), 0);
});

test('hiring needs the license, costs $5,000 and works once for each slot', () => {
    const unlicensed = dealer({ hasDealerLicense: false });
    unlicensed.logic.hireSlotManager(0);
    assert.strictEqual(unlicensed.state.balance, 100000);

    const { logic, state } = dealer({ balance: 14000 });
    logic.hireSlotManager(0);
    logic.hireSlotManager(0);
    logic.hireSlotManager(5); // there is no such slot
    assert.strictEqual(state.balance, 9000);
    logic.hireSlotManager(1);
    assert.strictEqual(state.balance, 4000);
    assert.strictEqual(logic.getSlotManager(0).on, true);
    assert.deepStrictEqual({ ...logic.getSlotManager(0).buys }, { common: true, rare: true, classic: false });

    const poor = dealer({ balance: 4999 });
    poor.logic.hireSlotManager(0);
    assert.strictEqual(poor.logic.getSlotManager(0), null);
});

test('a manager buys with your money for their own empty slot only', () => {
    const { logic, state } = managed();
    logic.processDealer();
    logic.processDealer();
    assert.strictEqual(state.dealerCars.length, 1);
    const car = state.dealerCars[0];
    assert.deepStrictEqual([car.slot, car.byManager, car.status, car.condition], [0, true, 'restoring', 'fair']);
    assert.strictEqual(state.balance, 95000 - car.buyPrice);
});

test('a manager restores the car, sells it and gives you the profit less 25%', () => {
    const { logic, state } = managed();
    logic.processDealer();
    const { buyPrice, value } = state.dealerCars[0];
    const before = state.balance;
    logic.processDealer(later(29000));
    assert.strictEqual(state.dealerCars[0].status, 'restoring');

    const price = Math.round(value * 1.3);
    const profit = price - buyPrice;
    logic.processDealer(later(31000));
    assert.strictEqual(state.dealerCars.length, 0);
    assert.strictEqual(state.balance, before + price - profit * 0.25);
    assert.strictEqual(state.lifetimeEarnings, profit * 0.75);
    const manager = logic.getSlotManager(0);
    assert.deepStrictEqual([manager.last.share, manager.last.cut, manager.earned],
        [profit * 0.75, profit * 0.25, profit * 0.75]);
});

test('a manager will not sell at a loss, and sells once demand improves', () => {
    const { logic, state } = managed({ dealerCars: [theirs()], carDemand: { common: 0.7, rare: 1, classic: 1 } });
    const before = state.balance;
    logic.processDealer(); // 1000 x 1.3 x 0.7 = 910, less than paid
    assert.strictEqual(state.dealerCars.length, 1);
    assert.strictEqual(state.balance, before);
    state.carDemand.common = 1;
    logic.processDealer();
    assert.strictEqual(state.balance, before + 1300 - 75);
});

test('a hidden fault is repaired from your money before the sale', () => {
    const { logic, state } = managed({ dealerCars: [theirs({ status: 'needs_repair' })], balance: 5200 });
    logic.processDealer(); // 200 left after hiring, repair costs 200
    assert.deepStrictEqual([state.balance, state.dealerCars[0].status, state.dealerCars[0].repairPaid], [0, 'restoring', 200]);
    logic.processDealer(later(16000));
    assert.strictEqual(logic.getSlotManager(0).last.share, 75); // profit 100, cut 25
});

test('a repair that cannot be paid waits, and money never goes below zero', () => {
    const { logic, state } = managed({ dealerCars: [theirs({ status: 'needs_repair' })], balance: 5199 });
    logic.processDealer();
    assert.deepStrictEqual([state.balance, state.dealerCars[0].status], [199, 'needs_repair']);
});

test('a manager never spends more than half your money, and waits 30 seconds to look again', () => {
    const { logic, state } = managed({ balance: 6000 }); // 1000 left, the car costs more than 500
    const start = Date.now();
    logic.processDealer(start);
    assert.strictEqual(state.dealerCars.length, 0);
    state.balance = 100000;
    logic.processDealer(start + 29999);
    assert.strictEqual(state.dealerCars.length, 0, 'no new car is rolled every frame');
    logic.processDealer(start + 30000);
    assert.strictEqual(state.dealerCars.length, 1);
});

test('a manager buys only the classes switched on', () => {
    const { logic, state } = managed({ balance: 1_000_000 });
    logic.toggleManagerClass(0, 'common');
    logic.toggleManagerClass(0, 'rare');
    logic.processDealer();
    assert.strictEqual(state.dealerCars.length, 0, 'nothing is switched on');
    logic.toggleManagerClass(0, 'classic');
    logic.processDealer();
    assert.strictEqual(state.dealerCars[0].tier, 'classic');
});

test('a manager who is switched off does nothing', () => {
    const { logic, state } = managed({ dealerCars: [theirs()] });
    logic.toggleSlotManager(0);
    logic.processDealer();
    assert.strictEqual(state.dealerCars.length, 1);
    assert.strictEqual(logic.isManagedCar(state.dealerCars[0]), false);
});

test('a car the manager bought pays their cut even when you press Sell', () => {
    const { logic, state } = managed({ dealerCars: [theirs()] });
    logic.toggleSlotManager(0); // switching off is no way round the cut
    logic.sellCar(0);
    assert.strictEqual(state.balance, 95000 + 1300 - 75);
    assert.strictEqual(state.lifetimeEarnings, 225);
    assert.deepStrictEqual({ ...logic.getSlotManager(0).last }, { share: 225, cut: 75 });
});

test('a manager car sold by hand at a loss pays no cut', () => {
    const { logic, state } = managed({ dealerCars: [theirs()], carDemand: { common: 0.7 } });
    logic.sellCar(0);
    assert.strictEqual(state.balance, 95000 + 910);
    assert.strictEqual(logic.getSlotManager(0).last, null);
});

test('a manager leaves a car you bought alone', () => {
    const { logic, state } = managed({ dealerCars: [own({ slot: 0 })] });
    logic.processDealer();
    assert.strictEqual(state.dealerCars.length, 1);
    assert.strictEqual(state.balance, 95000);
    assert.strictEqual(logic.isManagedCar(state.dealerCars[0]), false);
});

test('your own purchase goes to a slot without a working manager', () => {
    const lot = { tier: 'common', name: '2018 Sedan', value: 800, price: 800 };
    const { logic, state } = managed({ auctionCars: [{ ...lot }, { ...lot }, { ...lot }] });
    logic.buyAuction(0);
    assert.strictEqual(state.dealerCars[0].slot, 1);
    logic.buyAuction(0); // only the managed slot is free
    assert.strictEqual(state.dealerCars[1].slot, 0);
    logic.buyAuction(0);
    assert.strictEqual(state.dealerCars.length, 2);
});

test('the daily deal car also takes a slot', () => {
    const { logic, state } = managed({ businesses: [] });
    logic.checkDaily();
    logic.buyDeal();
    assert.strictEqual(state.dealerCars[0].slot, 1);
});

test('manager sales do not count for goals, daily tasks or achievements', () => {
    const { logic, state } = managed({ dealerCars: [theirs({ tier: 'classic' })], carDemand: { classic: 1.3 } });
    const daily = logic.checkDaily();
    daily.tasks = [logic.makeTask('carSale')];
    logic.processDealer();
    assert.deepStrictEqual([state.carsSold || 0, state.classicsSold || 0, state.hotSales || 0, daily.tasks[0].progress],
        [0, 0, 0, 0]);
});

test('managers are saved, and Prestige loses them', () => {
    const { game, logic } = managed({ lifetimeEarnings: 1_000_000 });
    game.window.saveGame();
    const next = createGame({ storage: game.storage });
    next.window.loadGame();
    assert.strictEqual(next.window.logic.getSlotManager(0).on, true);
    logic.prestige();
    assert.strictEqual(logic.getSlotManager(0), null);
});

test('the running game works the managers', () => {
    const { game, state, logic } = managed();
    game.run('window.performance = { now: () => 0 }; window.requestAnimationFrame = fn => { window.frame = fn; };');
    logic.startGameLoop();
    game.window.frame(16);
    assert.strictEqual(state.dealerCars.length, 1);
});
