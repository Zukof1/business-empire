// Short sounds made by the phone itself, so there are no sound files to download.
const SOUNDS = {
    tap: { notes: [880], seconds: 0.04 },
    cash: { notes: [660, 990], seconds: 0.07 },
    goal: { notes: [523, 659, 784], seconds: 0.1, buzz: 30 },
    alert: { notes: [220, 165], seconds: 0.12, buzz: [40, 60, 40] }
};
const SOUND_VOLUME = 0.08;
const SOUND_GAP_MS = 60; // the same sound again sooner than this is dropped

const sound = {
    context: null,
    playedAt: {},

    // Saved as "off", so older saves hear the game. Prestige leaves the choice alone.
    isOn() {
        return !window.state.soundOff;
    },

    toggle() {
        window.state.soundOff = this.isOn();
        this.play('cash'); // silent when it has just been switched off
        window.ui?.renderProfile();
        window.saveGame();
    },

    play(name) {
        const wanted = SOUNDS[name];
        if (!wanted || !this.isOn() || document.visibilityState === 'hidden') return;
        const now = Date.now();
        if (now - (this.playedAt[name] || 0) < SOUND_GAP_MS) return;
        this.playedAt[name] = now;

        // A phone that refuses sound must never stop the game
        try {
            this.playNotes(wanted);
            // Browsers refuse to buzz before the first tap
            if (wanted.buzz && window.navigator?.userActivation?.hasBeenActive !== false) {
                window.navigator?.vibrate?.(wanted.buzz);
            }
        } catch (e) {
            console.error('Sound failed:', e);
        }
    },

    playNotes({ notes, seconds }) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        // Made on first use, which is normally a tap: iPhone only allows sound that starts that way
        this.context ||= new Context();
        // iPhone also uses "interrupted", after the background or a call
        if (this.context.state !== 'running') this.context.resume()?.catch(() => {});

        notes.forEach((pitch, i) => {
            const start = this.context.currentTime + i * seconds;
            const note = this.context.createOscillator();
            const volume = this.context.createGain();
            note.type = 'triangle';
            note.frequency.value = pitch;
            volume.gain.setValueAtTime(SOUND_VOLUME, start);
            volume.gain.exponentialRampToValueAtTime(0.001, start + seconds); // fades out without a click
            note.connect(volume);
            volume.connect(this.context.destination);
            note.start(start);
            note.stop(start + seconds);
        });
    }
};

window.sound = sound;
