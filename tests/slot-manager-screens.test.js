const test = require('node:test');
const assert = require('node:assert');
const { createGame, fakeElement } = require('./harness');

function screen(state = {}) {
    const game = createGame({ files: ['state.js', 'logic.js', 'ui.js'] });
    const el = { auctionResultsList: fakeElement(), garageSlotsContainer: fakeElement(), dealerBadge: fakeElement('hidden') };
    game.window.ui.elements = el;
    Object.assign(game.window.state, {
        balance: 100000, hasDealerLicense: true, garageSlots: 2, auctionCars: [], dealerCars: [], portfolio: {},
        businesses: [], logs: [], carDemand: { common: 1, rare: 1, classic: 1 }, ...state
    });
    const { ui, logic } = game.window;
    const garage = () => (ui.renderGarage(), el.garageSlotsContainer.innerHTML);
    const auction = () => (ui.renderAuction(), el.auctionResultsList.innerHTML);
    return { game, el, ui, logic, state: game.window.state, garage, auction };
}

const car = (extra = {}) => ({ tier: 'common', name: '2005 Truck', condition: 'fair', km: 118700,
    value: 1000, price: 1000, buyPrice: 1000, status: 'ready', ...extra });
const manager = (extra = {}) => ({ on: true, buys: { common: true, rare: true, classic: false },
    last: null, earned: 0, nextLookAt: 0, ...extra });

test('auction and garage cards show the condition and the odometer', () => {
    const { auction, garage } = screen({ auctionCars: [car({ condition: 'poor', km: 214300 })], dealerCars: [car()] });
    const listed = auction();
    assert.match(listed, /cond-poor">Poor</);
    assert.match(listed, /Odometer[\s\S]*214,300 km/);
    assert.match(listed, /May have a hidden fault/);
    assert.match(garage(), /cond-fair">Fair<[\s\S]*118,700 km/);
});

test('an almost new car says it has no faults and cannot be inspected', () => {
    const { auction } = screen({ auctionCars: [car({ condition: 'new', km: 8200 })] });
    const listed = auction();
    assert.match(listed, /cond-new">Like new</);
    assert.match(listed, /Almost new: no faults/);
    assert.match(listed, /id="auctionInspect-0"[^>]*disabled/);
});

test('a car from an older save shows no condition or odometer', () => {
    const old = { tier: 'common', name: '2005 Truck', value: 900, buyPrice: 900, status: 'ready' };
    const { garage } = screen({ dealerCars: [old] });
    assert.doesNotMatch(garage(), /Odometer|cond-|undefined/);
});

test('every slot is numbered and offers its own manager', () => {
    const { garage } = screen({ balance: 4999 });
    const markup = garage();
    assert.match(markup, /Slot 1[\s\S]*Slot 2/);
    assert.match(markup, /Works this slot only\. Keeps 25%\./);
    assert.match(markup, /id="btnSlotManager-0"[^>]*hireSlotManager\(0\)[^>]*disabled[^>]*>\s*\$5,000\.00/);
    assert.match(markup, /hireSlotManager\(1\)/);
});

test('a hired slot shows the switch, the classes and the last sale', () => {
    const { garage, state } = screen({ slotManagers: { 0: manager() } });
    let markup = garage();
    assert.match(markup, /Slot 1 manager/);
    assert.match(markup, /aria-pressed="true"[^>]*toggleSlotManager\(0\)[^>]*>On</);
    assert.match(markup, /aria-pressed="true"[^>]*toggleManagerClass\(0, 'common'\)[^>]*>Common</);
    assert.match(markup, /aria-pressed="false"[^>]*toggleManagerClass\(0, 'classic'\)[^>]*>Classic</);
    assert.doesNotMatch(markup, /Last sale/);
    assert.doesNotMatch(markup, /hireSlotManager\(0\)/);
    assert.match(markup, /hireSlotManager\(1\)/);

    state.slotManagers[0] = manager({ on: false, last: { share: 198, cut: 66 } });
    markup = garage();
    assert.match(markup, /aria-pressed="false"[^>]*toggleSlotManager\(0\)[^>]*>Off</);
    assert.match(markup, /Last sale, your share[\s\S]*\+\$198\.00[\s\S]*Manager's cut[\s\S]*\$66\.00/);
});

test('an empty slot says what its manager is doing', () => {
    const { garage, state } = screen({ garageSlots: 1, slotManagers: { 0: manager() } });
    assert.match(garage(), /Your manager buys here/);
    state.slotManagers[0].nextLookAt = Date.now() + 20000;
    assert.match(garage(), /looking for a car you can afford/);
    state.slotManagers[0].buys = { common: false, rare: false, classic: false };
    assert.match(garage(), /Pick a class/);
    state.slotManagers[0].on = false;
    assert.match(garage(), /Buy a car at the auction/);
});

test('cars are drawn in their own slot, and their buttons point at the right car', () => {
    const { garage } = screen({ dealerCars: [car({ name: '2012 Hatchback', slot: 1 }),
        car({ name: '2018 Sedan', slot: 0, status: 'needs_repair' })] });
    const markup = garage();
    assert.ok(markup.indexOf('2018 Sedan') < markup.indexOf('Slot 2'));
    assert.ok(markup.indexOf('2012 Hatchback') > markup.indexOf('Slot 2'));
    assert.match(markup, /sellCar\(0\)/);
    assert.match(markup, /payForRepair\(1\)/);
});

test('a manager car says what it is waiting for', () => {
    const waiting = screen({ slotManagers: { 0: manager() }, dealerCars: [car({ slot: 0, byManager: true })] });
    assert.match(waiting.garage(), /Manager is waiting for demand to improve/);
    const broken = screen({ slotManagers: { 0: manager() },
        dealerCars: [car({ slot: 0, byManager: true, status: 'needs_repair' })] });
    assert.match(broken.garage(), /Manager repairs it once you can afford it/);
});

test('a manager car shows your profit after the cut', () => {
    const theirs = screen({ slotManagers: { 0: manager({ on: false }) }, dealerCars: [car({ slot: 0, byManager: true })] });
    assert.match(theirs.garage(), /Your profit after the 25% cut[\s\S]*\+\$225\.00/);
    const mine = screen({ dealerCars: [car({ slot: 0 })] });
    assert.match(mine.garage(), /Profit if sold now[\s\S]*\+\$300\.00/);
});

test('cars a manager looks after raise no alert', () => {
    const t = screen({ slotManagers: { 0: manager() }, dealerCars: [car({ slot: 0, byManager: true })] });
    t.ui.updateDealerBadge();
    assert.ok(t.el.dealerBadge.classList.contains('hidden'));
    const summary = () => t.ui.getBusinessSummaries().find(s => s.id === 'dealer');
    assert.strictEqual(summary().status, '1 manager working');
    t.state.slotManagers[0].on = false;
    t.ui.updateDealerBadge();
    assert.ok(!t.el.dealerBadge.classList.contains('hidden'));
    assert.strictEqual(summary().status, '1 ready to sell');
});
