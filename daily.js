// Daily tasks, the daily deal, Lifestyle set bonuses and achievements. Loads after logic.js and adds to `logic`.

const DAILY_TASK_COUNT = 3;
const DAILY_REWARD_SECONDS = 180; // of current earnings
const DAILY_REWARD_MIN = 200;
const EARN_TASK_SECONDS = 600;
const EARN_TASK_MIN = 200;
const STREAK_DAYS = 7;
const STREAK_STARS = 2;
const DEAL_DISCOUNTS = { car: 0.25, taxi: 0.25, home: 0.2 };
const DEAL_CLASSIC_CHANCE = 0.2; // otherwise the car is rare
const DEAL_NEW_CHANCE = 0.25; // otherwise it is in good condition

const shopsIn = state => (Array.isArray(state.businesses) ? state.businesses : []);
const pickOne = list => list[Math.floor(Math.random() * list.length)];

// `can` says whether the player is able to do the task at all
const DAILY_TASKS = {
    tap: { name: 'Tap 100 times', target: 100, can: () => true },
    collect: {
        name: 'Collect money 5 times', target: 5,
        can: (s, l) => shopsIn(s).some(b => !l.hasManager(b.id))
            || !!(s.taxi && !s.taxi.dispatcher && s.taxi.cars.length)
            || !!(s.rentals && !s.rentals.agent && s.rentals.homes.length)
    },
    upgrade: {
        name: 'Upgrade a shop', target: 1,
        can: (s, l) => shopsIn(s).some(b => b.id === 'retail' && !l.isMaxLevel(b))
    },
    carSale: { name: 'Sell 2 cars', target: 2, can: s => !!s.hasDealerLicense },
    taxiRepair: { name: 'Repair a taxi', target: 1, can: s => !!s.taxi?.cars.length },
    moveIn: { name: 'Move in a tenant', target: 1, can: s => !!s.rentals?.homes.length },
    shareProfit: { name: 'Make a profit on shares', target: 1, can: () => true },
    // Its target is set from the earnings on the day
    earn: {
        name: "Earn 10 minutes' worth of income",
        can: s => !!(shopsIn(s).length || s.taxi?.cars.length || s.rentals?.homes.length)
    }
};

// A bonus for good, once everything in a Lifestyle group is owned
const LIFESTYLE_SETS = {
    Style: { bonus: 0.25, text: 'Taps earn 25% more' },
    Homes: { bonus: 0.05, text: 'Rent +5%' },
    Toys: { bonus: 0.05, text: 'Away speed +5 points' },
    Experiences: { bonus: 0.02, text: '+2% income' }
};

const setsOwned = logic => Object.keys(LIFESTYLE_SETS).filter(type => logic.hasLifestyleSet(type)).length;
const taxisOf = (s, type) => (s.taxi?.cars || []).filter(car => !type || car.type === type).length;

// Each pays 1 Empire Star, once
const BADGES = [
    { id: 'shops', name: 'Shop empire', detail: 'All 3 shops at level 10', target: 3,
        count: s => shopsIn(s).filter(b => b.id === 'retail' && b.level >= 10).length },
    { id: 'fleet', name: 'Full fleet', detail: 'Own 6 taxis', target: 6, count: s => taxisOf(s) },
    { id: 'luxury', name: 'Luxury ride', detail: 'Own 3 luxury taxis', target: 3, count: s => taxisOf(s, 'luxury') },
    { id: 'classic', name: 'Classic dealer', detail: 'Sell a classic car', target: 1, count: s => s.classicsSold || 0 },
    { id: 'hotSale', name: 'Perfect timing', detail: 'Sell a car at 120% demand or better', target: 1,
        count: s => s.hotSales || 0 },
    { id: 'villa', name: 'Landlord', detail: 'Own a villa', target: 1,
        count: s => Number(!!s.rentals?.homes.some(h => h.type === 'villa')) },
    { id: 'allLet', name: 'Full house', detail: 'Have tenants in 4 homes', target: 4,
        count: s => (s.rentals?.homes || []).filter(h => h.tenant).length },
    { id: 'helpers', name: 'Hands free', detail: 'Hire the shop manager, dispatcher and agent', target: 3,
        count: s => Number(!!s.managers?.retail) + Number(!!s.taxi?.dispatcher) + Number(!!s.rentals?.agent) },
    { id: 'tenMillion', name: 'Ten million', detail: 'Earn $10M in all', target: 10000000, money: true,
        count: (s, l) => l.getAllTimeEarnings() },
    { id: 'hundredMillion', name: 'Hundred million', detail: 'Earn $100M in all', target: 100000000, money: true,
        count: (s, l) => l.getAllTimeEarnings() },
    { id: 'prestiges', name: 'Starting over', detail: 'Prestige 5 times', target: 5, count: s => s.prestigeCount || 0 },
    { id: 'oneSet', name: 'Collector', detail: 'Complete a Lifestyle set', target: 1, count: (s, l) => setsOwned(l) },
    { id: 'allSets', name: 'Has it all', detail: 'Complete all four Lifestyle sets', target: 4,
        count: (s, l) => setsOwned(l) },
    { id: 'streak', name: 'Devoted', detail: 'Reach a 7 day streak', target: 7, count: s => s.daily?.best || 0 },
    { id: 'taps', name: 'Busy fingers', detail: 'Tap 10,000 times', target: 10000, count: (s, l) => l.getAllTaps() },
    { id: 'shares', name: 'Shrewd investor', detail: 'Make $100k from shares in one run', target: 100000, money: true,
        count: s => Math.max(0, s.shareProfit || 0) }
];

Object.assign(logic, {
    getAllTimeEarnings() {
        return this.getPastEarnings() + (window.state.lifetimeEarnings || 0);
    },

    // Taps in every run. Older saves only have the count for this one.
    getAllTaps() {
        return window.state.allTaps ?? (window.state.totalClicks || 0);
    },

    // ---- Daily tasks and streak ----

    // The date on the phone as a whole number of days, so that days can be compared
    today(now = Date.now()) {
        const date = new Date(now);
        return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
    },

    hasBusiness() {
        const s = window.state;
        return !!(shopsIn(s).length || s.taxi || s.rentals || s.hasDealerLicense);
    },

    canDoTask(id) {
        return DAILY_TASKS[id].can(window.state, this);
    },

    getTaskName(id) {
        return DAILY_TASKS[id].name;
    },

    makeTask(id) {
        const earn = id === 'earn';
        const target = earn
            ? Math.max(EARN_TASK_MIN, Math.round(this.getPassiveIncome() * EARN_TASK_SECONDS))
            : DAILY_TASKS[id].target;
        return { id, progress: 0, target, base: earn ? this.getAllTimeEarnings() : 0, claimed: false };
    },

    // Tasks the player can do that are not among `taken`
    getFreeTasks(taken = []) {
        return Object.keys(DAILY_TASKS).filter(id => !taken.includes(id) && this.canDoTask(id));
    },

    drawTasks() {
        const pool = this.getFreeTasks();
        const tasks = [];
        while (tasks.length < DAILY_TASK_COUNT && pool.length) {
            tasks.push(this.makeTask(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]));
        }
        return tasks;
    },

    // Today's record, started afresh on a new day. Null until the player owns a business.
    // A clock set back leaves the latest day in place, so nothing new unlocks.
    startToday(now = Date.now()) {
        if (!this.hasBusiness()) return null;
        const old = window.state.daily;
        const today = this.today(now);
        if (old && today <= old.day) return old;

        window.state.daily = {
            day: today, tasks: this.drawTasks(), deal: this.makeDeal(), dealBought: false,
            streak: old?.streak || 0, doneDay: old?.doneDay ?? null, best: old?.best || 0
        };
        window.saveGame(); // saved at once, so reloading cannot draw again
        return window.state.daily;
    },

    // Also replaces anything that has stopped being possible, such as after a Prestige
    checkDaily(now = Date.now()) {
        const daily = this.startToday(now);
        if (!daily) return null;
        let changed = false;

        daily.tasks.forEach((task, i) => {
            if (this.getTaskProgress(task).met || this.canDoTask(task.id)) return;
            const free = this.getFreeTasks(daily.tasks.map(t => t.id));
            if (!free.length) return;
            daily.tasks[i] = this.makeTask(pickOne(free));
            changed = true;
        });

        if (!daily.dealBought && !(daily.deal && this.ownsDealBusiness(daily.deal.kind))) {
            const deal = this.makeDeal();
            if (deal || daily.deal) {
                daily.deal = deal;
                changed = true;
            }
        }
        if (changed) window.saveGame();
        return daily;
    },

    // Counted before anything is swapped, so the last possible upgrade still counts
    countToday(kind, amount = 1) {
        const task = this.startToday()?.tasks.find(t => t.id === kind && !t.claimed);
        if (task) task.progress = Math.min(task.target, task.progress + amount);
    },

    getTaskProgress(task) {
        const have = task.id === 'earn' ? this.getAllTimeEarnings() - task.base : task.progress;
        const met = task.claimed || have >= task.target;
        return { have: met ? task.target : Math.max(0, have), target: task.target, met };
    },

    getTaskReward() {
        return Math.max(DAILY_REWARD_MIN, Math.round(this.getPassiveIncome() * DAILY_REWARD_SECONDS));
    },

    claimTask(index) {
        const daily = this.checkDaily();
        const task = daily?.tasks[index];
        if (!task || task.claimed || !this.getTaskProgress(task).met) return;

        const reward = this.getTaskReward();
        task.claimed = true;
        task.progress = task.target;
        window.sound?.play('goal');
        this.addMoney(reward);
        this.logEvent(`Daily task done: ${this.money(reward)}`, "text-emerald-400");

        if (daily.tasks.every(t => t.claimed) && daily.doneDay !== daily.day) this.addStreakDay(daily);
        window.saveGame();
        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
        }
    },

    addStreakDay(daily) {
        daily.streak = daily.doneDay === daily.day - 1 ? daily.streak + 1 : 1;
        daily.doneDay = daily.day;
        daily.best = Math.max(daily.best, daily.streak);
        if (daily.streak % STREAK_DAYS) return;

        window.state.stars = this.getStars() + STREAK_STARS;
        const message = `${daily.streak} days in a row: ${this.formatStars(STREAK_STARS)}`;
        this.logEvent(message, "text-amber-400");
        window.ui?.showToast(message, 'good');
    },

    // The streak lasts until a whole day goes by without finishing
    getStreak(now = Date.now()) {
        const daily = window.state.daily;
        if (!daily || daily.doneDay === null) return 0;
        const today = Math.max(this.today(now), daily.day);
        return daily.doneDay >= today - 1 ? daily.streak : 0;
    },

    // Which day of the streak pays the next stars
    getNextStreakReward() {
        return { day: (Math.floor(this.getStreak() / STREAK_DAYS) + 1) * STREAK_DAYS, stars: STREAK_STARS };
    },

    // ---- Daily deal ----

    ownsDealBusiness(kind) {
        const s = window.state;
        return !!{ car: s.hasDealerLicense, taxi: s.taxi, home: s.rentals }[kind];
    },

    makeDeal() {
        const kinds = ['car', 'taxi', 'home'].filter(kind => this.ownsDealBusiness(kind));
        if (!kinds.length) return null;
        const kind = pickOne(kinds);
        if (kind === 'taxi') return { kind, type: pickOne(TAXI_CARS).id };
        if (kind === 'home') return { kind, type: pickOne(HOME_TYPES).id };

        const wanted = Math.random() < DEAL_CLASSIC_CHANCE ? 'classic' : 'rare'; // rolled once
        const tier = CAR_TIERS.find(t => t.id === wanted);
        // Never a worn car: a deal car is sold as having no fault
        const state = Math.random() < DEAL_NEW_CHANCE ? 'new' : 'good';
        return { kind, ...this.describeCar(tier, CAR_CONDITIONS.find(c => c.id === state)) };
    },

    // Today's offer with its prices, or null. `blocked` says why it cannot be bought.
    getDealOffer() {
        const daily = window.state.daily;
        const deal = daily?.deal;
        if (!deal || !this.ownsDealBusiness(deal.kind)) return null;

        let name, usual, blocked = null;
        if (deal.kind === 'car') {
            name = deal.name;
            usual = deal.value;
            if ((window.state.dealerCars || []).length >= this.getGarageSlots()) blocked = 'Garage full';
        } else if (deal.kind === 'taxi') {
            const type = this.getTaxiType(deal.type);
            name = type.name;
            usual = type.price;
            if (window.state.taxi.cars.length >= window.state.taxi.spaces) blocked = 'Fleet full';
        } else {
            name = this.getHomeType(deal.type).name;
            usual = this.getHomePrice(deal.type); // moves with today's prices
            if (window.state.rentals.homes.length >= this.getMaxHomes()) blocked = 'No room for another home';
        }
        if (daily.dealBought) blocked = 'Bought today';

        const discount = DEAL_DISCOUNTS[deal.kind];
        return { ...deal, name, usual, discount, price: Math.round(usual * (1 - discount)), blocked };
    },

    buyDeal() {
        const daily = this.checkDaily();
        const offer = this.getDealOffer();
        if (!offer || offer.blocked || !this.spend(offer.price)) return;
        daily.dealBought = true;

        if (offer.kind === 'car') {
            window.state.dealerCars = window.state.dealerCars || [];
            const slot = this.getFreeSlot();
            // A deal car never has a hidden fault
            window.state.dealerCars.push({ ...this.makeDealerCar({
                tier: offer.tier, name: offer.name, icon: offer.icon, condition: offer.condition, km: offer.km,
                value: offer.value, price: offer.price, hasHiddenFault: false
            }), slot });
        } else if (offer.kind === 'taxi') {
            this.addTaxi(offer.type);
        } else {
            this.addHome(offer.type);
        }
        window.sound?.play('cash');
        this.logEvent(`Took the deal: ${offer.name} for ${this.money(offer.price)}`, "text-amber-400");
        window.saveGame();
        this.refreshBusinessScreen();
    },

    // ---- Lifestyle sets ----

    hasLifestyleSet(type) {
        return LIFESTYLE_ITEMS.filter(item => item.type === type).every(item => window.state.lifestyle?.[item.id]);
    },

    getSetBonus(type) {
        return this.hasLifestyleSet(type) ? LIFESTYLE_SETS[type].bonus : 0;
    },

    // ---- Achievements ----

    // Once earned an achievement stays earned, whatever happens afterwards
    checkBadges() {
        BADGES.forEach(badge => {
            if (window.state.badges?.[badge.id] || badge.count(window.state, this) < badge.target) return;
            window.state.badges = { ...window.state.badges, [badge.id]: 'met' };
        });
    },

    getBadges() {
        return BADGES.map(badge => {
            const status = window.state.badges?.[badge.id];
            const have = status ? badge.target : Math.min(badge.count(window.state, this), badge.target);
            return {
                id: badge.id, name: badge.name, detail: badge.detail, money: !!badge.money,
                have, target: badge.target, met: !!status, claimed: status === 'claimed'
            };
        });
    },

    claimBadge(id) {
        if (window.state.badges?.[id] !== 'met') return;
        window.state.badges = { ...window.state.badges, [id]: 'claimed' };
        window.state.stars = this.getStars() + 1;
        window.sound?.play('goal');
        this.logEvent(`Achievement: ${BADGES.find(b => b.id === id).name}`, "text-amber-400");
        window.saveGame();
        if (window.ui) {
            window.ui.renderBadges();
            window.ui.updateUI();
        }
    }
});

window.LIFESTYLE_SETS = LIFESTYLE_SETS;
