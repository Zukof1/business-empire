const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, fakeElement } = require('./harness');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);
const HOUR = 3600 * 1000;
const NOW = 1_000_000_000_000;

function fresh(state = {}, options) {
    const game = createGame(options);
    Object.assign(game.window.state, { portfolio: {}, businesses: [], ...state });
    return { game, state: game.window.state, logic: game.window.logic };
}

const shop = (extra = {}) => ({ id: 'retail', level: 10, incomePerHour: 20 * 3600, lastPayout: NOW, ...extra });

// ---- Earning stars ----

test('a restart pays 3 stars at $1M, 6 at $4M and 15 at $25M', () => {
    [[999_999, 2], [1_000_000, 3], [4_000_000, 6], [25_000_000, 15], [0, 0]].forEach(([earned, stars]) => {
        assert.strictEqual(fresh({ lifetimeEarnings: earned }).logic.getStarsForRestart(), stars, `${earned}`);
    });
});

test('an older save gets 3 stars for each past Prestige', () => {
    assert.strictEqual(fresh({ prestigeCount: 4 }).logic.getStars(), 12);
    assert.strictEqual(fresh().logic.getStars(), 0);
});

test('prestige adds its stars to the old ones, once', () => {
    // 6 stars for two past Prestiges, then $2M of past earnings grows to $6M: 7 stars in all, less the 4 for $2M
    const { state, logic } = fresh({ prestigeCount: 2, lifetimeEarnings: 4_000_000 });
    logic.prestige();
    assert.strictEqual(state.prestigeCount, 3);
    assert.strictEqual(state.stars, 9);
    assert.strictEqual(logic.getStars(), 9);
    assert.strictEqual(state.pastEarnings, 6_000_000);
});

// A run: earn this much, then Prestige
function playRuns(...runs) {
    const made = fresh();
    for (const earned of runs) {
        made.state.lifetimeEarnings = earned;
        made.logic.prestige();
    }
    return made;
}

test('quick restarts earn no more stars than one long run', () => {
    assert.strictEqual(playRuns(4_000_000).state.stars, 6);
    assert.strictEqual(playRuns(1_000_000, 1_000_000, 1_000_000, 1_000_000).state.stars, 6);
    assert.strictEqual(playRuns(2_500_000, 1_500_000).state.stars, 6);
});

test('each restart pays only what the all-time total has newly reached', () => {
    const { state, logic } = playRuns(4_000_000);
    state.lifetimeEarnings = 1_000_000; // $5M all time is still 6 stars
    assert.strictEqual(logic.getStarsForRestart(), 0);
    state.lifetimeEarnings = 1_500_000; // $5.5M reaches the 7th
    assert.strictEqual(logic.getStarsForRestart(), 1);
});

test('how much more to earn for another star', () => {
    const { state, logic } = playRuns(4_000_000);
    state.lifetimeEarnings = 1_000_000;
    near(logic.getEarningsToNextStar(), 49e6 / 9 - 5e6);
    state.lifetimeEarnings += logic.getEarningsToNextStar() + 1;
    assert.strictEqual(logic.getStarsForRestart(), 1);
});

test('past earnings are kept through a reload', () => {
    const { game } = playRuns(4_000_000);
    const next = createGame({ storage: game.storage });
    next.window.loadGame();
    assert.strictEqual(next.window.state.pastEarnings, 4_000_000);
});

test('a restart that pays one star says so in the singular', () => {
    const { state, logic } = playRuns(4_000_000);
    let question;
    logic.ask = options => { question = options.message; };
    state.lifetimeEarnings = 1_500_000;
    logic.prestige();
    assert.match(question, /You get 1 Empire Star and/);
});

test('stars are counted from the earnings at the moment of agreeing', () => {
    const { game, state, logic } = fresh({ lifetimeEarnings: 1_000_000 });
    let agree;
    let question;
    logic.ask = (options, action) => { question = options.message; agree = action; };
    logic.prestige();
    assert.match(question, /3 Empire Stars/);
    assert.match(question, /stars and perks stay/);
    state.lifetimeEarnings = 4_000_000;
    agree();
    assert.strictEqual(game.window.state.stars, 6);
});

test('stars and perks survive prestige and a reload', () => {
    const { game, state, logic } = fresh({ stars: 4, perks: { longShift: 2 }, lifetimeEarnings: 1_000_000 });
    logic.prestige();
    const next = createGame({ storage: game.storage });
    next.window.loadGame();
    assert.strictEqual(next.window.state.stars, 7);
    assert.strictEqual(next.window.logic.getPerkLevel('longShift'), 2);
});

// ---- Buying perks ----

test('each perk costs what the design says, and stops at its top level', () => {
    const { logic } = fresh({ stars: 1000 });
    const prices = id => {
        const paid = [];
        while (logic.getPerkCost(id) !== null && paid.length < 5) {
            paid.push(logic.getPerkCost(id));
            logic.buyPerk(id);
        }
        return paid;
    };
    assert.deepStrictEqual(prices('headStart'), [1, 3, 6]);
    assert.deepStrictEqual(prices('longShift'), [2, 4, 6]);
    assert.deepStrictEqual(prices('nightManager'), [3, 8]);
    assert.deepStrictEqual(prices('goldenTouch'), [2, 5]);
    assert.deepStrictEqual(prices('taxiSpace'), [6]);
    assert.deepStrictEqual(prices('fifthHome'), [10]);
    assert.deepStrictEqual(prices('brand'), [4, 6, 8, 10, 12]);
});

test('buying takes the stars and saves at once', () => {
    const { game, state, logic } = fresh({ stars: 5 });
    logic.buyPerk('headStart');
    assert.strictEqual(state.stars, 4);
    assert.strictEqual(logic.getPerkLevel('headStart'), 1);
    assert.strictEqual(game.saved().stars, 4);
});

test('nothing happens without enough stars or at the top level', () => {
    const poor = fresh({ stars: 5 });
    poor.logic.buyPerk('fifthHome');
    assert.strictEqual(poor.state.stars, 5);
    assert.strictEqual(poor.logic.getPerkLevel('fifthHome'), 0);

    const full = fresh({ stars: 50, perks: { fifthHome: 1 } });
    full.logic.buyPerk('fifthHome');
    full.logic.buyPerk('nonsense');
    assert.strictEqual(full.state.stars, 50);
    assert.strictEqual(full.logic.getPerkLevel('fifthHome'), 1);
});

test('a player with only past Prestiges can spend those stars', () => {
    const { state, logic } = fresh({ prestigeCount: 1 });
    logic.buyPerk('longShift');
    assert.strictEqual(state.stars, 1);
});

// ---- What the perks change ----

test('head start gives money for the next run without counting it as earnings', () => {
    [[1, 5000], [2, 25000], [3, 100000]].forEach(([level, cash]) => {
        const { state, logic } = fresh({ perks: { headStart: level }, lifetimeEarnings: 1_000_000 });
        logic.prestige();
        assert.strictEqual(state.balance, cash);
        assert.strictEqual(state.lifetimeEarnings, 0);
    });
});

test('long shift and night manager pay more for time away', () => {
    const away = perks => {
        const { state, logic } = fresh({ perks, businesses: [shop({ lastPayout: NOW - 10 * HOUR })] });
        logic.processBusinessIncome(NOW);
        return state.away.amount;
    };
    // $20 a second: one full minute, then the reduced rate up to the limit
    near(away({}), 20 * (60 + (2 * 3600 - 60) * 0.25));
    near(away({ longShift: 3 }), 20 * (60 + (8 * 3600 - 60) * 0.25));
    near(away({ nightManager: 2 }), 20 * (60 + (2 * 3600 - 60) * 0.5));
});

test('rent earned while away follows the same perks', () => {
    const { game, state, logic } = fresh({ perks: { longShift: 1, nightManager: 1 } });
    state.rentals = { rent: 0, agent: false, nextId: 2, lastPayout: NOW - 10 * HOUR, marketMs: 0, market: {}, change: {},
        homes: [{ id: 1, type: 'studio', condition: 100, rentLevel: 'fair', late: false, minuteMs: 0,
            tenant: { name: 'Sam', type: 'average' }, applicants: null, waitUntil: null }] };
    logic.processBusinessIncome(NOW);
    near(game.window.state.away.amount, 60 * (60 + (4 * 3600 - 60) * 0.35));
});

test('golden touch makes a tap take more of the earnings', () => {
    [[0, 2], [1, 2.5], [2, 3]].forEach(([level, tap]) => {
        const { logic } = fresh({ perks: { goldenTouch: level }, businesses: [shop()] });
        near(logic.getClickValue(), tap);
    });
});

test('brand power adds 2% income a level, beside the Prestige bonus', () => {
    const { logic } = fresh({ prestigeCount: 1, perks: { brand: 5 }, businesses: [shop()] });
    near(logic.getPrestigeMultiplier(), 1.2);
    near(logic.getPassiveIncome(), 24);
});

test('the extra taxi space raises the fleet limit to 7', () => {
    const { state, logic } = fresh({ balance: 1_000_000, perks: { taxiSpace: 1 } });
    state.taxi = { fares: 0, spaces: 6, dispatcher: false, nextId: 1, cars: [] };
    assert.strictEqual(logic.canExpandFleet(), true);
    logic.expandTaxiFleet();
    assert.strictEqual(state.taxi.spaces, 7);
    assert.strictEqual(logic.canExpandFleet(), false);
});

test('the fifth home perk allows one more home', () => {
    const { state, logic } = fresh({ balance: 10_000_000 });
    logic.openRentals();
    for (let i = 0; i < 6; i++) logic.buyHome('studio');
    assert.strictEqual(state.rentals.homes.length, 4);
    state.perks = { fifthHome: 1 };
    for (let i = 0; i < 3; i++) logic.buyHome('studio');
    assert.strictEqual(state.rentals.homes.length, 5);
});

// ---- Higher ranks ----

test('there are three ranks above Billionaire Tycoon', () => {
    const { state, logic } = fresh();
    [[1_000_000, 'Billionaire Tycoon'], [10_000_000, 'Industry Giant'], [100_000_000, 'Global Magnate'],
        [1_000_000_000, 'Empire Legend']].forEach(([earned, rank]) => {
        state.lifetimeEarnings = earned;
        logic.updateRank();
        assert.strictEqual(state.rank, rank);
    });
});

// ---- Screens ----

function screen(state = {}) {
    const made = fresh(state, { files: ['state.js', 'logic.js', 'ui.js'] });
    const names = ['app', 'headerTitle', 'btnHeaderBack', 'profileView', 'profileHome', 'perkScreen', 'perkShopBtn',
        'statRank', 'statTotalEarnings', 'statTotalClicks', 'prestigeBtn', 'prestigeInfo', 'prestigeLoses', 'awayNote',
        'awayModal', 'awayAmount', 'awayDuration'];
    const el = Object.fromEntries(names.map(name => [name, fakeElement()]));
    el.perkScreen = fakeElement('hidden');
    el.app.dataset = {};
    made.game.window.ui.elements = el;
    made.game.window.ui.renderLifestyle = () => {};
    return { ...made, el, ui: made.game.window.ui };
}

test('the Stats screen has a perk shop button and screen', () => {
    for (const id of ['profileHome', 'perkScreen', 'perkShopBtn', 'prestigeLoses', 'awayNote']) {
        assert.match(html, new RegExp(`id="${id}"`));
    }
    assert.match(html, /<symbol id="i-star"/);
});

test('a locked Prestige says what it will pay', () => {
    const { ui, el } = screen({ lifetimeEarnings: 250_000, stars: 7 });
    ui.renderProfile();
    assert.match(el.prestigeInfo.innerText, /\$750\.0k more.*3 Empire Stars.*\+10%/);
    assert.ok(el.prestigeLoses.classList.contains('hidden'));
    assert.strictEqual(el.perkShopBtn.innerText, 'Perk shop (7 stars)');
});

test('an open Prestige shows the stars, the bonus and what is lost', () => {
    const { ui, el } = screen({ lifetimeEarnings: 4_000_000, prestigeCount: 1, stars: 1 });
    ui.renderProfile();
    // $1M is assumed for the past Prestige, so $5M all time: 6 stars less the 3 already counted
    assert.strictEqual(el.prestigeInfo.innerText,
        'Restart now for 3 Empire Stars and a permanent +20% income bonus. Earn $444.4k more for another star.');
    assert.match(el.prestigeLoses.innerText, /rental homes.*Lifestyle collection, stars and perks stay/);
    assert.ok(!el.prestigeLoses.classList.contains('hidden'));
    assert.strictEqual(el.perkShopBtn.innerText, 'Perk shop (1 star)');
});

test('a locked Prestige that would pay nothing yet says how to get a star', () => {
    const { ui, el } = screen({ pastEarnings: 25_000_000, prestigeCount: 3, lifetimeEarnings: 0 });
    ui.renderProfile();
    assert.match(el.prestigeInfo.innerText, /with 0 Empire Stars.*Earn \$3\.44M for a star\./);
});

test('the perk shop lists every perk with its level, effect and price', () => {
    const { ui, el } = screen({ stars: 7, perks: { headStart: 1, fifthHome: 1 } });
    ui.showPerks();
    const markup = el.perkScreen.innerHTML;
    for (const name of ['Head start', 'Long shift', 'Night manager', 'Golden touch', 'Extra taxi space', 'Fifth home',
        'Brand power']) {
        assert.match(markup, new RegExp(name));
    }
    assert.match(markup, /Begin each run with \$25\.0k/);
    assert.match(markup, /Level 1 of 3/);
    assert.match(markup, /Time away counts up to 4 hours/);
    assert.match(markup, /Level 1 of 1[\s\S]*Top level/);
    assert.doesNotMatch(markup, /buyPerk\('fifthHome'\)/);
    assert.match(markup, /<button[^>]*buyPerk\('headStart'\)[^>]*>3<small>stars/);
    assert.match(markup, /<button[^>]*buyPerk\('taxiSpace'\)[^>]*>6<small>stars/);
    assert.strictEqual(el.headerTitle.innerText, 'Perks');
    assert.ok(el.profileHome.classList.contains('hidden'));
    assert.ok(!el.perkScreen.classList.contains('hidden'));
});

test('a perk too dear to buy is greyed out', () => {
    const { ui, el } = screen({ stars: 2 });
    ui.showPerks();
    assert.match(el.perkScreen.innerHTML, /<button[^>]*disabled[^>]*buyPerk\('fifthHome'\)|<button[^>]*buyPerk\('fifthHome'\)[^>]*disabled/);
    assert.doesNotMatch(el.perkScreen.innerHTML, /<button[^>]*buyPerk\('longShift'\)[^>]*disabled/);
});

test('buying refreshes the shop', () => {
    const { ui, el, logic } = screen({ stars: 7 });
    ui.showPerks();
    logic.buyPerk('longShift');
    assert.match(el.perkScreen.innerHTML, /Level 1 of 3/);
});

test('back and the tabs both close the perk shop', () => {
    const { ui, el, state } = screen({ activeTab: 'profile' });
    ui.showPerks();
    ui.goBack();
    assert.ok(el.perkScreen.classList.contains('hidden'));
    assert.ok(!el.profileHome.classList.contains('hidden'));
    assert.strictEqual(el.headerTitle.innerText, 'Your empire');
    assert.ok(el.btnHeaderBack.classList.contains('hidden'));

    ui.showPerks();
    ui.switchTab('profile');
    assert.ok(el.perkScreen.classList.contains('hidden'));
    assert.strictEqual(state.activeTab, 'profile');
});

test('the welcome back note follows the perks', () => {
    const { ui, el } = screen({ away: { amount: 5, ms: HOUR }, perks: { longShift: 2, nightManager: 2 } });
    ui.renderAwayModal();
    assert.strictEqual(el.awayNote.innerText, 'While you are away your businesses work at 50% speed, for up to 6 hours.');
});
