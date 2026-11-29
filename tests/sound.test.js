const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGame, fakeElement } = require('./harness');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function fresh(state = {}, files = ['state.js', 'logic.js', 'sound.js']) {
    const game = createGame({ files });
    Object.assign(game.window.state, { portfolio: {}, businesses: [], ...state });
    return { game, state: game.window.state, logic: game.window.logic, sound: game.window.sound };
}

// A stand-in for the phone's sound and buzz
function speakers(game) {
    const heard = { notes: [], buzzes: [], contexts: 0 };
    game.window.AudioContext = class {
        constructor() { heard.contexts++; this.currentTime = 0; this.state = 'running'; this.destination = {}; }
        createOscillator() {
            const note = { frequency: {}, connect() {}, start() { heard.notes.push(note.frequency.value); }, stop() {} };
            return note;
        }
        createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    };
    game.window.navigator = { vibrate: pattern => heard.buzzes.push(pattern) };
    return heard;
}

// Records which sounds the game asks for
function listen(game) {
    const asked = [];
    game.window.sound.play = name => asked.push(name);
    return asked;
}

test('sound is on to begin with and plays notes', () => {
    const { game, sound } = fresh();
    const heard = speakers(game);
    assert.strictEqual(sound.isOn(), true);
    sound.play('cash');
    assert.deepStrictEqual(heard.notes, [660, 990]);
});

test('only goals and warnings buzz the phone', () => {
    const { game, sound } = fresh();
    const heard = speakers(game);
    sound.play('tap');
    sound.play('cash');
    assert.strictEqual(heard.buzzes.length, 0);
    sound.play('goal');
    sound.play('alert');
    assert.strictEqual(heard.buzzes.length, 2);
});

test('switched off, nothing sounds or buzzes', () => {
    const { game, sound } = fresh();
    const heard = speakers(game);
    sound.toggle();
    assert.strictEqual(sound.isOn(), false);
    sound.play('goal');
    assert.deepStrictEqual([heard.notes.length, heard.buzzes.length], [0, 0]);
});

test('switching it back on is heard at once', () => {
    const { game, sound } = fresh({ soundOff: true });
    const heard = speakers(game);
    sound.toggle();
    assert.ok(heard.notes.length > 0);
});

test('the choice is saved and survives a reload and a Prestige', () => {
    const { game, sound, logic } = fresh({ lifetimeEarnings: 1_000_000 });
    sound.toggle();
    logic.prestige();
    const next = createGame({ storage: game.storage, files: ['state.js', 'logic.js', 'sound.js'] });
    next.window.loadGame();
    assert.strictEqual(next.window.sound.isOn(), false);
});

test('one sound system is reused, and a burst of the same sound plays once', () => {
    const { game, sound } = fresh();
    const heard = speakers(game);
    sound.play('cash');
    sound.play('cash');
    sound.play('tap');
    assert.strictEqual(heard.contexts, 1);
    assert.strictEqual(heard.notes.length, 3);
});

// An iPhone reports "interrupted" after the app has been in the background or after a call
test('sound the phone paused is started again, whatever the phone calls the pause', () => {
    for (const [state, restarts] of [['suspended', 1], ['interrupted', 1], ['running', 0]]) {
        const { game, sound } = fresh();
        speakers(game);
        let resumed = 0;
        sound.context = new game.window.AudioContext();
        sound.context.state = state;
        sound.context.resume = () => { resumed++; return Promise.resolve(); };
        sound.play('cash');
        assert.strictEqual(resumed, restarts, state);
    }
});

test('nothing sounds while the game is hidden', () => {
    const { game, sound } = fresh();
    const heard = speakers(game);
    game.window.document.visibilityState = 'hidden';
    sound.play('alert');
    assert.strictEqual(heard.notes.length, 0);
});

test('a phone without sound or buzz still plays the game', () => {
    const { sound } = fresh();
    assert.doesNotThrow(() => sound.play('goal'));
    assert.doesNotThrow(() => sound.play('nonsense'));
});

test('tapping, collecting, selling, goals and perks are heard', () => {
    const { game, state, logic } = fresh({ totalClicks: 20, stars: 5 });
    const asked = listen(game);
    const heard = (name, action) => {
        asked.length = 0;
        action();
        assert.ok(asked.includes(name), `${name} not played: ${asked}`);
    };
    heard('tap', () => logic.doWork({}));
    heard('goal', () => logic.claimGoal());
    heard('goal', () => logic.buyPerk('headStart'));
    state.businesses = [{ id: 'retail', level: 1, accumulated: 5, incomePerHour: 7200, lastPayout: 0 }];
    heard('cash', () => logic.collectIncomeByIndex(0));
    state.businesses[0].accumulated = 5;
    heard('cash', () => logic.collectIncome('retail'));
    state.businesses[0].accumulated = 5;
    heard('cash', () => logic.collectAllIncome());
    state.taxi = { fares: 9, spaces: 3, dispatcher: false, nextId: 2, cars: [{ id: 1, type: 'sedan', km: 0, broken: false }] };
    heard('cash', () => logic.collectFares());
    heard('cash', () => logic.sellTaxi(1));
    state.rentals = { rent: 9, agent: false, homes: [], nextId: 1, market: {}, change: {} };
    heard('cash', () => logic.collectRent());
    state.away = { amount: 5, ms: 1000 };
    heard('cash', () => logic.collectAway());
    state.dealerCars = [{ tier: 'common', name: 'Sedan', value: 1000, buyPrice: 1000, status: 'ready' }];
    heard('cash', () => logic.sellCar(0));
    state.portfolio = { GOL: { shares: 1, totalSpent: 100 } };
    heard('cash', () => logic.sellStock('GOL', 1));
});

test('warnings are heard, good news is not a warning', () => {
    const { game } = fresh({}, ['state.js', 'logic.js', 'sound.js', 'ui.js']);
    const asked = listen(game);
    game.window.document.createElement = () => ({ setAttribute() {}, remove() {}, appendChild() {} });
    game.window.ui.elements = { toastContainer: { appendChild() {} } };
    game.window.ui.showToast('Dividend', 'good');
    assert.deepStrictEqual(asked, []);
    game.window.ui.showToast('Your sedan broke down.');
    assert.deepStrictEqual(asked, ['alert']);
});

test('the Stats screen has a sound switch that shows its state', () => {
    assert.match(read('index.html'), /<button id="soundBtn"/);
    const { game, sound } = fresh({}, ['state.js', 'logic.js', 'sound.js', 'ui.js']);
    const attributes = {};
    const el = { statRank: fakeElement(), statTotalEarnings: fakeElement(), statTotalClicks: fakeElement(), soundBtn: fakeElement() };
    el.soundBtn.setAttribute = (name, value) => { attributes[name] = String(value); };
    game.window.ui.elements = el;
    game.window.ui.renderProfile();
    assert.strictEqual(el.soundBtn.innerText, 'On');
    assert.ok(el.soundBtn.classList.contains('btn-yellow'));
    sound.toggle();
    assert.strictEqual(el.soundBtn.innerText, 'Off');
    assert.strictEqual(attributes['aria-pressed'], 'false');
});

test('the page and the bundler both load the sound script', () => {
    assert.match(read('index.html'), /<script src="sound\.js\?v=\d+"><\/script>/);
    assert.match(read('buildBundle.js'), /'sound\.js'/);
});
