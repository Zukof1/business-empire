const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, fakeElement } = require('./harness');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

const shop = () => ({ id: 'retail', level: 1, incomePerHour: 20 * 3600, lastPayout: Date.now(), accumulated: 0 });
const taxi = (cars = 0) => ({ fares: 0, spaces: 3, dispatcher: false, nextId: 9,
    cars: Array.from({ length: cars }, (_, i) => ({ id: i + 1, type: 'hatchback', km: 0, broken: false })) });

function screen(state = {}) {
    const game = createGame({ files: ['state.js', 'logic.js', 'ui.js'] });
    Object.assign(game.window.state, { activeTab: 'vault', portfolio: {}, businesses: [shop()], balance: 1_000_000,
        taxi: taxi(0), ...state });
    const names = ['app', 'headerTitle', 'btnHeaderBack', 'vaultHome', 'businessDetail', 'businessesList',
        'storeCountDisplay', 'todayCard', 'profileHome', 'profileView', 'perkScreen', 'badgeScreen', 'badgesBtn',
        'statRank', 'statTotalEarnings', 'statTotalClicks', 'lifestyleContent'];
    const el = Object.fromEntries(names.map(name => [name, fakeElement()]));
    el.badgeScreen = fakeElement('hidden');
    el.perkScreen = fakeElement('hidden');
    el.app.dataset = {};
    const nodes = {};
    const node = id => (nodes[id] ||= Object.assign(fakeElement(), { style: {} }));
    game.window.ui.elements = el;
    game.window.document.getElementById = node;
    return { game, el, nodes, node, ui: game.window.ui, logic: game.window.logic, state: game.window.state };
}

// Today with fixed tasks and a taxi deal
function today(extra = {}) {
    const t = screen(extra);
    const daily = t.logic.checkDaily();
    daily.tasks = ['tap', 'collect', 'upgrade'].map(id => t.logic.makeTask(id));
    daily.deal = { kind: 'taxi', type: 'sedan' };
    return { ...t, daily };
}

test('the page has a place for each new screen', () => {
    for (const id of ['todayCard', 'badgesBtn', 'badgeScreen']) assert.match(html, new RegExp(`id="${id}"`));
    assert.ok(html.indexOf('id="startBusinessBtn"') < html.indexOf('id="todayCard"'));
    assert.match(html, /<script src="daily\.js\?v=\d+"><\/script>/);
});

test('the Today card is hidden until there is a business', () => {
    const t = screen({ businesses: [], taxi: null });
    t.ui.renderTodayCard();
    assert.ok(t.el.todayCard.classList.contains('hidden'));
});

test('the Today card shows the tasks done and the streak, or what can be claimed', () => {
    const t = today();
    t.ui.renderTodayCard();
    assert.ok(!t.el.todayCard.classList.contains('hidden'));
    assert.match(t.el.todayCard.innerHTML, /0 of 3 tasks done/);
    assert.match(t.el.todayCard.innerHTML, /0 day streak/);
    t.daily.tasks[0].progress = 100;
    t.ui.renderTodayCard();
    assert.match(t.el.todayCard.innerHTML, /1 reward to claim/);
});

test('the Today screen lists the tasks, the streak and the deal', () => {
    const t = today();
    t.daily.tasks[0].progress = 100;
    t.ui.showBusiness('today');
    const markup = t.el.businessDetail.innerHTML;
    assert.strictEqual(t.el.headerTitle.innerText, 'Today');
    assert.match(markup, /Tap 100 times/);
    assert.match(markup, /Reward \$3,600\.00/);
    assert.match(markup, /2 stars on day 7/);
    assert.match(markup, /<button[^>]*claimTask\(0\)[^>]*>Claim</);
    assert.match(markup, /<button[^>]*disabled[^>]*>Not yet</);
    assert.match(markup, /Today's deal[\s\S]*25% off[\s\S]*Reliable sedan[\s\S]*taxi-sedan\.jpg|Today's deal[\s\S]*taxi-sedan\.jpg[\s\S]*Reliable sedan/);
    assert.match(markup, /buyDeal\(\)[\s\S]*Buy for \$15\.0k/);
});

test('progress moves without rebuilding the screen, and finishing a task rebuilds it', () => {
    const t = today();
    t.ui.showBusiness('today');
    t.el.businessDetail.innerHTML = 'untouched';
    t.daily.tasks[0].progress = 40;
    t.ui.syncBusinessScreen();
    assert.strictEqual(t.el.businessDetail.innerHTML, 'untouched');
    assert.strictEqual(t.node('taskText-0').innerText, '40 of 100');
    assert.strictEqual(t.node('taskBar-0').style.width, '40%');
    t.daily.tasks[0].progress = 100;
    t.ui.syncBusinessScreen();
    assert.match(t.el.businessDetail.innerHTML, /claimTask\(0\)/);
});

test('claimed tasks say Done, and a finished day says to come back', () => {
    const t = today();
    t.daily.tasks.forEach(task => { task.claimed = true; task.progress = task.target; });
    t.ui.showBusiness('today');
    assert.match(t.el.businessDetail.innerHTML, /Come back tomorrow/);
    assert.doesNotMatch(t.el.businessDetail.innerHTML, /claimTask/);
});

test('the deal button says why it cannot be used', () => {
    const full = today({ taxi: taxi(3) });
    full.ui.showBusiness('today');
    assert.match(full.el.businessDetail.innerHTML, /<button[^>]*disabled[^>]*>Fleet full</);

    const poor = today({ balance: 0 });
    poor.ui.showBusiness('today');
    assert.match(poor.el.businessDetail.innerHTML, /<button[^>]*id="btnDeal"[^>]*disabled/);

    const bought = today();
    bought.daily.dealBought = true;
    bought.ui.showBusiness('today');
    assert.match(bought.el.businessDetail.innerHTML, /Bought today/);
    assert.doesNotMatch(bought.el.businessDetail.innerHTML, /buyDeal/);
});

test('with no deal business the screen says how to get deals', () => {
    const t = screen({ taxi: null });
    t.ui.showBusiness('today');
    assert.match(t.el.businessDetail.innerHTML, /Deals start once you own/);
});

test('the Achievements button counts what is earned and waiting', () => {
    const t = screen({ activeTab: 'profile', prestigeCount: 5 });
    t.ui.renderProfile();
    assert.strictEqual(t.el.badgesBtn.innerText, 'Achievements: 0 of 16');
    t.logic.checkBadges();
    t.ui.renderProfile();
    assert.strictEqual(t.el.badgesBtn.innerText, 'Achievements: 1 to claim');
});

test('the Achievements screen puts what can be claimed first', () => {
    const t = screen({ activeTab: 'profile', prestigeCount: 5, badges: { classic: 'claimed', prestiges: 'met' } });
    t.ui.showBadges();
    const markup = t.el.badgeScreen.innerHTML;
    assert.strictEqual(t.el.headerTitle.innerText, 'Achievements');
    assert.ok(t.el.profileHome.classList.contains('hidden'));
    assert.match(markup, /2 of 16/);
    assert.match(markup, /<button[^>]*claimBadge\('prestiges'\)/);
    assert.ok(markup.indexOf('Starting over') < markup.indexOf('Shop empire'));
    assert.ok(markup.indexOf('Shop empire') < markup.indexOf('Classic dealer'));
    assert.match(markup, /Classic dealer[\s\S]*Earned/);

    t.logic.claimBadge('prestiges');
    assert.doesNotMatch(t.el.badgeScreen.innerHTML, /claimBadge\('prestiges'\)/);
});

test('achievement progress moves without rebuilding, and back closes the screen', () => {
    const t = screen({ activeTab: 'profile', lifetimeEarnings: 1_000_000 });
    t.ui.showBadges();
    t.el.badgeScreen.innerHTML = 'untouched';
    t.state.lifetimeEarnings = 2_000_000;
    t.ui.syncVisualsSilently();
    assert.strictEqual(t.el.badgeScreen.innerHTML, 'untouched');
    assert.strictEqual(t.node('badgeText-tenMillion').innerText, '$2.00M of $10.00M');
    t.ui.goBack();
    assert.ok(t.el.badgeScreen.classList.contains('hidden'));
    assert.ok(!t.el.profileHome.classList.contains('hidden'));
});

test('each Lifestyle group shows its set bonus', () => {
    const t = screen({ lifestyle: { wardrobe: 1, watch: 1, getaway: 1, party: 1, 'world-tour': 1 } });
    t.ui.renderLifestyle();
    const markup = t.el.lifestyleContent.innerHTML;
    assert.match(markup, /Taps earn 25% more[\s\S]*?2 of 3/);
    assert.match(markup, /\+2% income[\s\S]*?Active/);
    assert.strictEqual((markup.match(/Set bonus/g) || []).length, 4);
});
