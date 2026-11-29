const BUSINESS_DATA = [
    // A shop has a ceiling: income grows by the same step each level up to maxLevel
    { id: 'retail', name: 'Retail Shop', icon: '🏪', baseCost: 100, costMult: 1.15, income: 2, maxOwn: 3, maxLevel: 10, upgradeStep: 100 },
    // Hidden until each is rebuilt with its own gameplay. Ones already owned keep working.
    { id: 'startup', name: 'Tech Startup', icon: '💻', baseCost: 2500, costMult: 1.15, income: 60, maxOwn: 2, hidden: true },
    { id: 'estate', name: 'Real Estate Firm', icon: '🏢', baseCost: 50000, costMult: 1.15, income: 1500, maxOwn: 2, hidden: true },
    { id: 'corp', name: 'Mega Corporation', icon: '🌐', baseCost: 1000000, costMult: 1.15, income: 40000, maxOwn: 1, hidden: true }
];

const TAXI_OPEN_COST = 10000;
const TAXI_CARS = [
    { id: 'hatchback', name: 'Cheap hatchback', label: 'Cheap', price: 4000, perSecond: 15, maxKm: 100000, breakChance: 0.20, breakdowns: 'Often' },
    { id: 'sedan', name: 'Reliable sedan', label: 'Reliable', price: 20000, perSecond: 40, maxKm: 300000, breakChance: 0.05, breakdowns: 'Rare' },
    { id: 'luxury', name: 'Luxury saloon', label: 'Luxury', price: 80000, perSecond: 200, maxKm: 150000, breakChance: 0.10, breakdowns: 'Sometimes, costly' }
];
const TAXI_KM_PER_MS = 12500 / 60000;
const TAXI_REPAIR_RATE = 0.10;
const TAXI_SELL_RATE = 0.5;
const TAXI_START_SPACES = 3;
const TAXI_MAX_SPACES = 6;
const TAXI_SPACE_COST = 25000;
const DISPATCHER_COST = 25000;

const RENTAL_OPEN_COST = 150000;
const HOME_TYPES = [
    // repair is the price of fixing a completely wrecked home
    { id: 'studio', name: 'Studio flat', short: 'Studio', price: 40000, rent: 60, repair: 4000, repairs: 'Cheap' },
    { id: 'house', name: 'Family house', short: 'House', price: 150000, rent: 250, repair: 22500, repairs: 'Medium' },
    { id: 'villa', name: 'Villa', short: 'Villa', price: 600000, rent: 1100, repair: 120000, repairs: 'Costly' }
];
// wear is condition points a minute; a tenant who stays twice as long has stay 2
const TENANT_TYPES = [
    { id: 'careful', label: 'Careful', pay: 0.85, wear: 2, stay: 2, lateChance: 0, note: 'Half the wear, stays twice as long' },
    { id: 'average', label: 'Average', pay: 1, wear: 4, stay: 1, lateChance: 0, note: 'No surprises' },
    { id: 'late', label: 'Rich but late', pay: 1.3, wear: 4, stay: 1, lateChance: 0.2, note: 'Pays nothing 1 minute in 5' },
    { id: 'rough', label: 'Rough', pay: 1.4, wear: 20, stay: 1, lateChance: 0, note: 'Wears the home fast' }
];
const RENT_LEVELS = [
    { id: 'low', label: 'Low', pay: 0.8, leaveChance: 0.03, waitMs: 30000 },
    { id: 'fair', label: 'Fair', pay: 1, leaveChance: 0.08, waitMs: 60000 },
    { id: 'high', label: 'High', pay: 1.25, leaveChance: 0.20, waitMs: 90000 }
];
const TENANT_NAMES = ['Alex', 'Sam', 'Jordan', 'Priya', 'Maria', 'Chen', 'Omar', 'Lucy', 'Diego', 'Aisha', 'Noah', 'Yuki'];
const APPLICANT_COUNT = 3;
const MAX_HOMES = 4;
const AGENT_COST = 100000;
const HOME_SELL_FEE = 0.10;
const RENT_LOST_PER_DAMAGE = 0.005; // for each point of condition below 100
const HOME_MARKET_MS = 60000;
const HOME_MARKET_STEP = 5;
const HOME_MARKET_MIN = 80;
const HOME_MARKET_MAX = 125;

const RESTORE_TIME_MS = 30000;
const REPAIR_TIME_EXTENSION_MS = 15000;
const LICENSE_COST = 2500;
const TAX_RATE = 0.005; // 0.5%
const TAX_INTERVAL_MS = 60000;
const TAX_FREE_AMOUNT = 100000; // only money above this is taxed

const TAP_INCOME_SHARE = 0.05; // of what the businesses earn each second
const DIVIDEND_RATE = 0.001; // 0.1%
const STOCK_DELIST_AT = 0.1; // of the starting price

const AWAY_GRACE_MS = 60 * 1000;
const AWAY_CAP_MS = 2 * 60 * 60 * 1000;
const AWAY_RATE = 0.25;
// Longest step the tax, dividend and market timers take in one frame, so time away is not replayed
const MAX_FRAME_MS = 1000;

const PRESTIGE_EARNINGS = 1000000;
const PRESTIGE_LOSES = 'money, businesses, managers, taxis, rental homes, stocks, cars and dealer license';

// Shown one at a time; each pays once ever. `count` says how far along the player is.
const shopsOwned = state => (Array.isArray(state.businesses) ? state.businesses : []).filter(b => b.id === 'retail');
const GOALS = [
    { name: 'Tap 20 times', cash: 80, target: 20, count: s => s.totalClicks || 0 },
    { name: 'Open a Retail Shop', cash: 50, target: 1, count: s => shopsOwned(s).length },
    { name: 'Get a shop to level 3', cash: 200, target: 3, count: s => Math.max(0, ...shopsOwned(s).map(b => b.level || 1)) },
    { name: 'Hire a shop manager', cash: 500, target: 1, count: s => Number(!!s.managers?.retail) },
    { name: 'Own 3 shops', cash: 1000, target: 3, count: s => shopsOwned(s).length },
    { name: 'Sell your first car', cash: 1500, target: 1, count: s => s.carsSold || 0 },
    { name: 'Open the Taxi Company', cash: 2000, target: 1, count: s => Number(!!s.taxi) },
    { name: 'Own 2 taxis', cash: 4000, target: 2, count: s => s.taxi?.cars.length || 0 },
    { name: 'Hire a dispatcher', cash: 5000, target: 1, count: s => Number(!!s.taxi?.dispatcher) },
    { name: 'Open Rental Properties', cash: 20000, target: 1, count: s => Number(!!s.rentals) },
    { name: 'Move in your first tenant', cash: 10000, target: 1, count: s => Number(!!s.rentals?.homes.some(h => h.tenant)) },
    { name: 'Prestige for the first time', stars: 3, target: 1, count: s => s.prestigeCount || 0 }
];

// Empire Stars: paid by each Prestige, spent on perks that last for good
const STARS_AT_THRESHOLD = 3;
const STARS_PER_PAST_PRESTIGE = 3; // for saves from before stars existed
const HOUR_MS = 60 * 60 * 1000;
// `values` start with level 0, the game without the perk. Brand power has no top level.
const PERKS = [
    { id: 'headStart', name: 'Head start', costs: [1, 3, 6], values: [0, 5000, 25000, 100000] },
    { id: 'longShift', name: 'Long shift', costs: [2, 4, 6], values: [AWAY_CAP_MS, 4 * HOUR_MS, 6 * HOUR_MS, 8 * HOUR_MS] },
    { id: 'nightManager', name: 'Night manager', costs: [3, 8], values: [AWAY_RATE, 0.35, 0.5] },
    { id: 'goldenTouch', name: 'Golden touch', costs: [2, 5], values: [TAP_INCOME_SHARE, 0.075, 0.1] },
    { id: 'taxiSpace', name: 'Extra taxi space', costs: [6], values: [TAXI_MAX_SPACES, TAXI_MAX_SPACES + 1] },
    { id: 'fifthHome', name: 'Fifth home', costs: [10], values: [MAX_HOMES, MAX_HOMES + 1] },
    { id: 'brand', name: 'Brand power', baseCost: 4, costStep: 2, step: 0.02 }
];

// Things to spend money on for fun. They earn nothing.
const LIFESTYLE_ITEMS = [
    { id: 'wardrobe', name: 'Designer wardrobe', type: 'Style', price: 5000, icon: 'shirt' },
    { id: 'watch', name: 'Luxury watch', type: 'Style', price: 25000, icon: 'watch' },
    { id: 'diamond-watch', name: 'Diamond watch', type: 'Style', price: 250000, icon: 'gem' },
    { id: 'apartment', name: 'City apartment', type: 'Homes', price: 100000, icon: 'building' },
    { id: 'beach-house', name: 'Beach house', type: 'Homes', price: 750000, icon: 'sun' },
    { id: 'mansion', name: 'Mansion', type: 'Homes', price: 5000000, icon: 'home' },
    { id: 'sports-car', name: 'Sports car', type: 'Toys', price: 50000, icon: 'car' },
    { id: 'yacht', name: 'Yacht', type: 'Toys', price: 2000000, icon: 'boat' },
    { id: 'jet', name: 'Private jet', type: 'Toys', price: 50000000, icon: 'plane' },
    { id: 'getaway', name: 'Weekend getaway', type: 'Experiences', price: 10000, icon: 'sun', repeatable: true },
    { id: 'party', name: 'Huge party', type: 'Experiences', price: 100000, icon: 'party', repeatable: true },
    { id: 'world-tour', name: 'World tour', type: 'Experiences', price: 1000000, icon: 'globe', repeatable: true }
];
const LIFESTYLE_LEVELS = [
    { from: 0, name: 'Getting by' },
    { from: 10000, name: 'Comfortable' },
    { from: 100000, name: 'Well off' },
    { from: 1000000, name: 'Luxury living' },
    { from: 10000000, name: 'High society' },
    { from: 50000000, name: 'Living legend' }
];

const MANAGER_COST_MULT = 10;
const MILESTONE_LEVELS = [5, 10, 15, 20]; // income doubles at each

const CAR_TIERS = [
    { id: 'common', label: 'Common', chance: 0.70, min: 500, max: 1200, markup: 0.30, fault: 0.15,
      models: [['2018 Sedan', '🚗'], ['2012 Hatchback', '🚙'], ['2005 Truck', '🛻'], ['2020 SUV', '🚙']] },
    { id: 'rare', label: 'Rare', chance: 0.25, min: 3000, max: 8000, markup: 0.45, fault: 0.25,
      models: [['1994 Coupe', '🚘'], ['2015 Sports Car', '🏎️']] },
    { id: 'classic', label: 'Classic', chance: 0.05, min: 20000, max: 50000, markup: 0.70, fault: 0.35,
      models: [['1967 Fastback', '🏎️'], ['1955 Roadster', '🚘']] }
];
// `worth` multiplies the class price, and so the sale price; `fault` multiplies the class fault chance
const CAR_CONDITIONS = [
    { id: 'poor', label: 'Poor', chance: 0.25, worth: 0.6, fault: 2, km: [150000, 300000] },
    { id: 'fair', label: 'Fair', chance: 0.35, worth: 0.85, fault: 1.3, km: [60000, 150000] },
    { id: 'good', label: 'Good', chance: 0.30, worth: 1.1, fault: 0.7, km: [15000, 60000] },
    { id: 'new', label: 'Like new', chance: 0.10, worth: 1.5, fault: 0, km: [500, 15000] }
];
// A manager works one garage slot, spending the player's money and keeping a cut of each profit
const SLOT_MANAGER_COST = 5000;
const SLOT_MANAGER_CUT = 0.25;
const SLOT_MANAGER_SPEND_LIMIT = 0.5; // never more than this share of the player's money on one car
const SLOT_MANAGER_LOOK_MS = 30000; // wait after finding only a car that costs too much
const INSPECT_RATE = 0.05;
const HAGGLE_DISCOUNT = 0.10;
const HAGGLE_CHANCE = 0.5;
const REPAIR_RATE = 0.20;
const DEMAND_MIN = 0.6;
const DEMAND_MAX = 1.3;
const DEMAND_INTERVAL_MS = 60000;
const AUCTION_COOLDOWN_MS = 30000;

const MARKET_UPDATE_MS = 5000;
const DIVIDEND_INTERVAL_MS = 120000;

const MARKET_DATA = [
    { id: 'GOL', name: 'Goldman Trust', basePrice: 100, minVol: -0.02, maxVol: 0.02 },
    { id: 'TEC', name: 'Cyberdyne Sys', basePrice: 150, minVol: -0.05, maxVol: 0.05 },
    { id: 'VOL', name: 'Volatile X', basePrice: 50, minVol: -0.15, maxVol: 0.15 },
    { id: 'EXE', name: 'Exertion Tech', basePrice: 75, minVol: -0.12, maxVol: 0.12 },
    { id: 'WAN', name: 'Wander Elec', basePrice: 120, minVol: -0.05, maxVol: 0.05 },
    { id: 'CAN', name: 'Cansed Motors', basePrice: 90, minVol: -0.03, maxVol: 0.03 },
    { id: '4XS', name: '4X Streaming', basePrice: 110, minVol: -0.04, maxVol: 0.04 },
    { id: 'FLN', name: 'Fellas Banking', basePrice: 40, minVol: -0.17, maxVol: 0.17 },
    { id: 'HBS', name: 'Hakke Building Sys', basePrice: 80, minVol: -0.04, maxVol: 0.04 }
];

let stockPrices = {};
let stockHistory = {};
let stockTrails = {}; // recent prices, for the charts
const PRICE_TRAIL_LENGTH = 24;

const RANKS = [
    { from: 0, name: 'Novice Hustler' },
    { from: 10000, name: 'Local Operator' },
    { from: 50000, name: 'Regional Manager' },
    { from: 250000, name: 'Elite Investor' },
    { from: 1000000, name: 'Billionaire Tycoon' },
    { from: 10000000, name: 'Industry Giant' },
    { from: 100000000, name: 'Global Magnate' },
    { from: 1000000000, name: 'Empire Legend' }
];
window.stockMultiplier = '1'; // '1' or 'max'
MARKET_DATA.forEach(s => {
    stockPrices[s.id] = s.basePrice;
    stockHistory[s.id] = 0;
    stockTrails[s.id] = [s.basePrice];
});


// Core Logic Setup
const logic = {
    // Asks in the game's own box; the action runs only if the player agrees.
    // Some in-app browsers silently refuse the built-in pop-up, so it is only a fallback.
    ask(options, action) {
        if (window.ui) window.ui.ask(options, action);
        else if (confirm(options.message)) action();
    },

    // Formatted amount including its dollar sign
    money(amount) {
        return window.ui ? window.ui.formatMoney(amount) : '$' + amount.toFixed(2);
    },

    getPrestigeMultiplier() {
        const count = window.state.prestigeCount || 0;
        return 1 + (count * 0.10) + this.getPerkValue('brand') + this.getSetBonus('Experiences'); // +10% per prestige
    },

    // ---- Goals ----

    // The goal to show now, or null once all are done. Once met it stays met,
    // so a tenant leaving or a taxi wearing out cannot take the reward away.
    checkGoal() {
        const done = window.state.goalsClaimed || 0;
        const goal = GOALS[done];
        if (!goal) return null;
        const have = goal.count(window.state);
        if (have >= goal.target) window.state.goalMet = true;
        const met = !!window.state.goalMet;
        return {
            number: done + 1, total: GOALS.length, name: goal.name, cash: goal.cash || 0, stars: goal.stars || 0,
            target: goal.target, have: met ? goal.target : Math.min(have, goal.target), met
        };
    },

    claimGoal() {
        const goal = this.checkGoal();
        if (!goal || !goal.met) return;
        window.state.goalsClaimed = goal.number;
        window.state.goalMet = false;
        window.sound?.play('goal');
        if (goal.stars) window.state.stars = this.getStars() + goal.stars;
        if (goal.cash) this.addMoney(goal.cash);
        this.logEvent(`Goal done: ${goal.name}`, "text-emerald-400");
        window.saveGame();
        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
        }
    },

    // ---- Empire Stars and perks ----

    getStars() {
        return window.state.stars ?? STARS_PER_PAST_PRESTIGE * (window.state.prestigeCount || 0);
    },

    // Earned in every run before this one. Older saves only know how often they restarted.
    getPastEarnings() {
        return window.state.pastEarnings ?? (window.state.prestigeCount || 0) * PRESTIGE_EARNINGS;
    },

    // Stars that a total of earnings is worth, over all runs together
    getStarsForTotal(total) {
        return Math.floor(STARS_AT_THRESHOLD * Math.sqrt(Math.max(0, total) / PRESTIGE_EARNINGS));
    },

    // Only what the all-time total has newly reached, so many short runs pay no more than one long one
    getStarsForRestart(earned = window.state.lifetimeEarnings || 0) {
        const past = this.getPastEarnings();
        return this.getStarsForTotal(past + earned) - this.getStarsForTotal(past);
    },

    getEarningsToNextStar() {
        const total = this.getPastEarnings() + (window.state.lifetimeEarnings || 0);
        const next = this.getStarsForTotal(total) + 1;
        return (next / STARS_AT_THRESHOLD) ** 2 * PRESTIGE_EARNINGS - total;
    },

    formatStars(count) {
        return `${count} Empire ${count === 1 ? 'Star' : 'Stars'}`;
    },

    getPerk(id) {
        return PERKS.find(perk => perk.id === id);
    },

    getPerkLevel(id) {
        return window.state.perks?.[id] || 0;
    },

    getPerkValue(id, level = this.getPerkLevel(id)) {
        const perk = this.getPerk(id);
        return perk.values ? perk.values[Math.min(level, perk.values.length - 1)] : perk.step * level;
    },

    // Stars for the next level, or null when there is none
    getPerkCost(id) {
        const perk = this.getPerk(id);
        if (!perk) return null;
        const level = this.getPerkLevel(id);
        return perk.costs ? perk.costs[level] ?? null : perk.baseCost + perk.costStep * level;
    },

    buyPerk(id) {
        const cost = this.getPerkCost(id);
        if (cost === null || this.getStars() < cost) return;
        window.state.stars = this.getStars() - cost;
        window.sound?.play('goal');
        window.state.perks = { ...window.state.perks, [id]: this.getPerkLevel(id) + 1 };
        this.logEvent(`Bought the ${this.getPerk(id).name} perk`, "text-amber-400");
        window.saveGame();
        if (window.ui) {
            window.ui.renderPerks();
            window.ui.updateUI();
        }
    },

    getAwayCapMs() {
        return this.getPerkValue('longShift');
    },

    getAwayRate() {
        return this.getPerkValue('nightManager') + this.getSetBonus('Toys');
    },

    getMaxTaxiSpaces() {
        return this.getPerkValue('taxiSpace');
    },

    getPrestigeRemaining() {
        return Math.max(0, PRESTIGE_EARNINGS - (window.state.lifetimeEarnings || 0));
    },

    // The earning rate already includes the prestige bonus
    getClickValue() {
        const tap = this.getPrestigeMultiplier() + this.getPassiveIncome() * this.getPerkValue('goldenTouch');
        return tap * (1 + this.getSetBonus('Style'));
    },

    getBusinessCost(id) {
        const b = BUSINESS_DATA.find(x => x.id === id);
        const businesses = Array.isArray(window.state.businesses) ? window.state.businesses : [];
        let count = businesses.filter(biz => biz.id === id).length;

        // Handle legacy retail stores if they exist but haven't been migrated to the businesses object yet
        if (id === 'retail' && count === 0 && window.state.retailStores > 0) {
            count = window.state.retailStores;
        }

        return b.baseCost * Math.pow(b.costMult, count);
    },

    getBusinessUpgradeCost(businessObj) {
        const bData = BUSINESS_DATA.find(x => x.id === businessObj.id);
        if (bData.upgradeStep) return bData.upgradeStep * (businessObj.level || 1);
        const baseUpgrade = bData.baseCost * 0.5;
        return baseUpgrade * Math.pow(1.8, (businessObj.level || 1) - 1);
    },

    isMaxLevel(businessObj) {
        const bData = BUSINESS_DATA.find(x => x.id === businessObj.id);
        return !!bData.maxLevel && (businessObj.level || 1) >= bData.maxLevel;
    },

    getBusinessIncome(businessObj) {
        const bData = BUSINESS_DATA.find(x => x.id === businessObj.id);
        const level = businessObj.level || 1;
        if (bData.maxLevel) return bData.income * Math.min(level, bData.maxLevel) * 3600;
        return (bData.income * 3600) * Math.pow(1.6, level - 1) * this.getMilestone(level).multiplier;
    },

    getMilestone(level) {
        const reached = MILESTONE_LEVELS.filter(l => level >= l);
        const next = MILESTONE_LEVELS.find(l => level < l) || null;
        const from = reached.length ? reached[reached.length - 1] : 1;
        return {
            multiplier: Math.pow(2, reached.length),
            next,
            progress: next ? (level - from) / (next - from) : 1
        };
    },

    // Saved income figures can be out of date when the rules change
    refreshBusinessIncome() {
        if (!Array.isArray(window.state.businesses)) return;
        window.state.businesses.forEach(b => {
            const bData = BUSINESS_DATA.find(x => x.id === b.id);
            if (!bData) return;
            if (bData.maxLevel) b.level = Math.min(b.level || 1, bData.maxLevel);
            b.incomePerHour = this.getBusinessIncome(b);
        });
    },

    hasManager(id) {
        return !!(window.state.managers && window.state.managers[id]);
    },

    getManagerCost(id) {
        return BUSINESS_DATA.find(x => x.id === id).baseCost * MANAGER_COST_MULT;
    },

    buyManager(id) {
        const businesses = Array.isArray(window.state.businesses) ? window.state.businesses : [];
        if (this.hasManager(id) || !businesses.some(b => b.id === id)) return;

        const cost = this.getManagerCost(id);
        if (window.state.balance < cost) return;

        window.state.balance -= cost;
        window.state.managers = { ...window.state.managers, [id]: true };
        const bData = BUSINESS_DATA.find(x => x.id === id);
        this.logEvent(`Hired a manager for ${bData.name}`, "text-amber-400");
        this.collectIncome(id);

        if (window.ui) {
            window.ui.renderBusinesses();
            window.ui.updateUI();
        }
    },

    upgradeBusiness(index) {
        if (!Array.isArray(window.state.businesses)) return;
        const b = window.state.businesses[index];
        if (!b || this.isMaxLevel(b)) return;

        const cost = this.getBusinessUpgradeCost(b);
        if (window.state.balance >= cost) {
            window.state.balance -= cost;
            b.level = (b.level || 1) + 1;
            b.incomePerHour = this.getBusinessIncome(b);
            if (b.id === 'retail') this.countToday('upgrade');
            
            const bData = BUSINESS_DATA.find(x => x.id === b.id);
            this.logEvent(`Upgraded ${bData.name} to Level ${b.level}`, "text-amber-400");
            
            if (window.ui) {
                window.ui.renderBusinesses();
                window.ui.updateUI();
            }
        } else {
            if (window.ui) window.ui.showToast(`Not enough funds. Need ${this.money(cost - window.state.balance)} more.`);
        }
    },

    collectIncomeByIndex(index) {
        if (!Array.isArray(window.state.businesses)) return;
        const b = window.state.businesses[index];
        if (b && (b.accumulated || 0) > 0) {
            const amount = b.accumulated;
            b.accumulated = 0;
            window.sound?.play('cash');
            this.countToday('collect');
            this.addMoney(amount);
            
            const bData = BUSINESS_DATA.find(x => x.id === b.id);
            this.logEvent(`Collected ${this.money(amount)} from ${bData.name} Lvl ${b.level || 1}`, "text-emerald-400");
            
            if (window.ui) {
                window.ui.triggerBalancePulse('green');
                window.ui.updateUI();
            }
        }
    },

    getPassiveIncome() {
        let income = 0;
        const businesses = Array.isArray(window.state.businesses) ? window.state.businesses : [];
        
        businesses.forEach(b => {
            if (b.incomePerHour) {
                income += (b.incomePerHour / 3600);
            }
        });

        if (businesses.length === 0 && window.state.retailStores > 0) {
            const retailData = BUSINESS_DATA.find(x => x.id === 'retail');
            income += window.state.retailStores * retailData.income;
        }

        return income * this.getPrestigeMultiplier() + this.getTaxiRate() + this.getRentRate();
    },

    processBusinessIncome(now = Date.now()) {
        const businesses = Array.isArray(window.state.businesses) ? window.state.businesses : [];
        const prestigeMulti = this.getPrestigeMultiplier();
        let awayEarned = 0;
        let longestGap = 0;
        let managedEarned = 0;

        businesses.forEach(b => {
            if (!b.incomePerHour || !b.lastPayout) {
                if (!b.lastPayout) b.lastPayout = now;
                return;
            }
            const gap = now - b.lastPayout;
            b.lastPayout = now; // also recovers from a clock that was moved backwards
            if (gap <= 0) return;

            const perMs = (b.incomePerHour / 3600 / 1000) * prestigeMulti;
            if (gap <= AWAY_GRACE_MS) {
                if (this.hasManager(b.id)) managedEarned += perMs * gap;
                else b.accumulated = (b.accumulated || 0) + perMs * gap;
            } else {
                // Away: a short interruption is paid in full, the rest at a reduced rate up to a limit
                const reducedMs = Math.min(gap, this.getAwayCapMs()) - AWAY_GRACE_MS;
                awayEarned += perMs * (AWAY_GRACE_MS + reducedMs * this.getAwayRate());
                longestGap = Math.max(longestGap, gap);
            }
        });

        // Rent follows the same clock, so one welcome back total covers everything
        const rent = this.settleRent(now);
        managedEarned += rent.managed;
        awayEarned += rent.away;
        longestGap = Math.max(longestGap, rent.gap);

        // Added quietly: this runs every frame, so no glow or log
        if (managedEarned > 0) {
            window.state.balance += managedEarned;
            window.state.lifetimeEarnings += managedEarned;
            this.updateRank();
        }

        if (awayEarned > 0) {
            const waiting = window.state.away || { amount: 0, ms: 0 };
            window.state.away = { amount: waiting.amount + awayEarned, ms: waiting.ms + longestGap };
        }
    },

    collectAway() {
        const away = window.state.away;
        if (!away) return;
        window.state.away = null;
        window.sound?.play('cash');
        this.addMoney(away.amount);
        window.state.daily?.tasks.forEach(t => { if (t.id === 'earn') t.base += away.amount; });
        this.logEvent(`Collected ${this.money(away.amount)} earned while away`, "text-emerald-400");
        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
        }
        window.saveGame();
    },

    collectIncome(id) {
        if (!Array.isArray(window.state.businesses)) return;
        let totalCollected = 0;
        window.state.businesses.forEach(b => {
            if (b.id === id && b.accumulated > 0) {
                totalCollected += b.accumulated;
                b.accumulated = 0;
            }
        });

        if (totalCollected > 0) {
            window.sound?.play('cash');
            this.countToday('collect');
            this.addMoney(totalCollected);
            const bData = BUSINESS_DATA.find(x => x.id === id);
            const name = bData ? bData.name : 'Business';
            this.logEvent(`Collected ${this.money(totalCollected)} from ${name}`, "text-emerald-400");
            if (window.ui) {
                window.ui.triggerBalancePulse('green');
                window.ui.updateUI();
            }
        }
    },

    collectAllIncome() {
        this.collectFares();
        this.collectRent();
        if (!Array.isArray(window.state.businesses)) return;
        let totalCollected = 0;
        window.state.businesses.forEach(b => {
            if (b.accumulated > 0) {
                totalCollected += b.accumulated;
                b.accumulated = 0;
            }
        });

        if (totalCollected > 0) {
            window.sound?.play('cash');
            this.countToday('collect');
            this.addMoney(totalCollected);
            this.logEvent(`Collected ${this.money(totalCollected)} from All Portfolios`, "text-emerald-400");
            if (window.ui) {
                window.ui.triggerBalancePulse('green');
                window.ui.updateUI();
            }
        }
    },

    getPortfolioValue() {
        let total = 0;
        if (!window.state.portfolio) return 0;
        for (const [sym, data] of Object.entries(window.state.portfolio)) {
            total += data.shares * (stockPrices[sym] || 0);
        }
        return total;
    },

    logEvent(msg, colorClass) {
        const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: "numeric", minute: "numeric", second: "numeric" });
        window.state.logs.unshift({ msg, colorClass, time });
        if (window.state.logs.length > 3) window.state.logs.pop();
        if (window.ui && window.ui.renderLogs) window.ui.renderLogs();
    },

    updateMarketPrices() {
        MARKET_DATA.forEach(s => {
            const range = s.maxVol - s.minVol;
            const change = Math.random() * range + s.minVol;
            const oldPrice = stockPrices[s.id];
            stockPrices[s.id] = oldPrice * (1 + change);

            if (stockPrices[s.id] > oldPrice) stockHistory[s.id] = 1;
            else if (stockPrices[s.id] < oldPrice) stockHistory[s.id] = -1;
            else stockHistory[s.id] = 0;

            const trail = stockTrails[s.id];
            trail.push(stockPrices[s.id]);
            if (trail.length > PRICE_TRAIL_LENGTH) trail.splice(0, trail.length - PRICE_TRAIL_LENGTH);

            if (stockPrices[s.id] < s.basePrice * STOCK_DELIST_AT) this.relistStock(s);
        });
    },

    // A price with a floor could not lose, so a collapsed share is sold off and listed afresh
    relistStock(stock) {
        if (window.state.portfolio?.[stock.id]) {
            this.sellStock(stock.id, 'max');
            const message = `${stock.name} collapsed. Your shares were sold.`;
            this.logEvent(message, "text-red-400");
            window.ui?.showToast(message);
        }
        stockPrices[stock.id] = stock.basePrice;
        stockHistory[stock.id] = 0;
        // Updated in place so the rest of the game keeps seeing the same list
        stockTrails[stock.id].splice(0, Infinity, stock.basePrice);
    },

    getPriceChange(id) {
        const trail = stockTrails[id];
        if (!trail || trail.length < 2) return 0;
        const [before, now] = trail.slice(-2);
        return (now - before) / before * 100;
    },

    buyStock(sym, amount = 1) {
        const price = stockPrices[sym];
        let buyAmount = amount;

        if (amount === 'max') {
            buyAmount = Math.floor(window.state.balance / price);
            if (buyAmount <= 0) return;
        }

        const cost = price * buyAmount;

        if (window.state.balance >= cost) {
            window.state.balance -= cost;
            if (!window.state.portfolio[sym]) {
                window.state.portfolio[sym] = { shares: 0, totalSpent: 0 };
            }
            window.state.portfolio[sym].shares += buyAmount;
            window.state.portfolio[sym].totalSpent += cost;

            if (window.ui && window.ui.triggerBalancePulse) window.ui.triggerBalancePulse('red');
            if (window.ui && window.ui.renderMarket) window.ui.renderMarket();
            if (window.ui && window.ui.updateUI) window.ui.updateUI();
        }
    },

    sellStock(sym, amount = 1) {
        if (!window.state.portfolio[sym] || window.state.portfolio[sym].shares <= 0) return;

        const price = stockPrices[sym];
        const port = window.state.portfolio[sym];

        let sellAmount = amount;
        if (amount === 'max') {
            sellAmount = port.shares;
        }

        if (sellAmount > port.shares) sellAmount = port.shares;

        const returns = price * sellAmount;
        window.sound?.play('cash');

        // Add money to balance
        window.state.balance += returns;

        // Calculate average price before selling to correctly adjust totalSpent
        const avgPrice = port.totalSpent / port.shares;

        const profit = returns - avgPrice * sellAmount;
        this.recordTradeProfit(profit);
        window.state.shareProfit = (window.state.shareProfit || 0) + profit;
        if (profit > 0.005) this.countToday('shareProfit'); // not a rounding crumb

        // Decrement shares
        port.shares -= sellAmount;
        port.totalSpent -= (avgPrice * sellAmount); // Reduce totalSpent proportionally

        // Clean up empty portfolios
        if (port.shares <= 0) {
            delete window.state.portfolio[sym];
        }

        if (window.ui && window.ui.triggerBalancePulse) window.ui.triggerBalancePulse('green');
        if (window.ui && window.ui.renderMarket) window.ui.renderMarket();
        if (window.ui && window.ui.updateUI) window.ui.updateUI();
    },

    doWork(e) {
        const yieldVal = this.getClickValue();
        this.addMoney(yieldVal);
        window.state.allTaps = this.getAllTaps() + 1; // before this run's count rises
        window.state.totalClicks++;
        this.countToday('tap');
        window.sound?.play('tap');

        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
            window.ui.createParticle(e, `+$${yieldVal.toFixed(2)}`);
            if (window.threeEffects && window.threeEffects.triggerClickPulse) {
                window.threeEffects.triggerClickPulse(e.clientX, e.clientY);
            }
        }
    },

    // Profit from trading counts as earnings. Losses must be won back first,
    // so buying and selling over and over cannot farm Prestige.
    recordTradeProfit(profit) {
        window.state.tradeProfit = (window.state.tradeProfit || 0) + profit;
        const uncounted = window.state.tradeProfit - (window.state.tradeCounted || 0);
        if (uncounted <= 0) return;
        window.state.tradeCounted = window.state.tradeProfit;
        window.state.lifetimeEarnings += uncounted;
        this.updateRank();
    },

    getPrestigeLossText() {
        return `You lose your ${PRESTIGE_LOSES}.`;
    },

    addMoney(amount) {
        window.state.balance += amount;
        window.state.lifetimeEarnings += amount;
        this.updateRank();
        
        if (window.threeEffects && window.threeEffects.triggerBalanceGlow) {
            window.threeEffects.triggerBalanceGlow();
        }
    },

    toggleStockMultiplier() {
        if (window.stockMultiplier === '1') window.stockMultiplier = 'max';
        else window.stockMultiplier = '1';
        if (window.ui) window.ui.renderMarket();
    },

    updateRank() {
        const earned = window.state.lifetimeEarnings;
        window.state.rank = RANKS.filter(r => earned >= r.from).pop().name;
    },

    getRankProgress() {
        const earned = window.state.lifetimeEarnings || 0;
        const current = RANKS.filter(r => earned >= r.from).pop();
        const next = RANKS.find(r => r.from > earned);
        if (!next) return { next: null, remaining: 0, progress: 1 };
        return {
            next: next.name,
            remaining: next.from - earned,
            progress: (earned - current.from) / (next.from - current.from)
        };
    },

    prestige() {
        if (this.getPrestigeRemaining() > 0) return;
        this.ask({
            title: 'Prestige?',
            message: `${this.getPrestigeLossText()} Your Lifestyle collection, stars and perks stay. `
                + `You get ${this.formatStars(this.getStarsForRestart())} and an extra permanent +10% income bonus.`,
            yes: 'Prestige',
            danger: true
        }, () => {
            if (this.getPrestigeRemaining() > 0) return;
            // Counted before the Prestige number rises and the earnings are cleared
            window.state.stars = this.getStars() + this.getStarsForRestart();
            window.state.pastEarnings = this.getPastEarnings() + window.state.lifetimeEarnings;
            window.state.allTaps = this.getAllTaps();
            window.state.shareProfit = 0;
            window.state.prestigeCount = (window.state.prestigeCount || 0) + 1;
            window.state.balance = this.getPerkValue('headStart');
            window.state.businesses = [];
            window.state.retailStores = 0;
            window.state.portfolio = {};
            window.state.dealerCars = [];
            window.state.carDealership = null;
            window.state.hasDealerLicense = false;
            window.state.lifetimeEarnings = 0;
            window.state.tradeProfit = 0;
            window.state.tradeCounted = 0;
            window.state.totalClicks = 0;
            window.state.away = null;
            window.state.managers = {};
            window.state.slotManagers = {};
            window.state.taxi = null;
            window.state.rentals = null;
            window.state.auctionCars = [];
            window.state.nextAuctionAt = 0;
            window.state.garageSlots = 1;
            window.state.rank = 'Novice Hustler';

            this.logEvent(`Prestiged to Level ${window.state.prestigeCount}!`, "text-amber-400");
            window.saveGame();
            location.reload();
        });
    },

    buyBusiness(id) {
        try {
            if (!Array.isArray(window.state.businesses)) window.state.businesses = [];

            const b = BUSINESS_DATA.find(x => x.id === id);
            if (b.hidden) return;
            let count = window.state.businesses.filter(biz => biz.id === id).length;

            if (b.maxOwn && count >= b.maxOwn) {
                if (window.ui) window.ui.showToast(`Maximum ${b.name} limit reached.`);
                return;
            }

            const cost = this.getBusinessCost(id);
            if (window.state.balance >= cost) {
                window.state.balance -= cost;
                
                const b = BUSINESS_DATA.find(x => x.id === id);
                
                window.state.businesses.push({
                    id: id,
                    level: 1,
                    incomePerHour: b.income * 3600,
                    lastPayout: Date.now()
                });

                // Sync legacy
                if (id === 'retail') window.state.retailStores = window.state.businesses.filter(biz => biz.id === 'retail').length;

                this.logEvent(`Acquired ${b.name} for ${this.money(cost)}`, "text-amber-400");

                if (window.ui) {
                    window.ui.renderBusinesses();
                    window.ui.updateUI();
                }
            } else {
                if (window.ui) window.ui.showToast(`Not enough funds. Need ${this.money(cost - window.state.balance)} more.`);
            }
        } catch (e) {
            if (window.ui) window.ui.showToast('Error: ' + e.message);
            console.error("buyBusiness error:", e);
        }
    },

    getLicenseCost() {
        return LICENSE_COST;
    },

    buyLicense() {
        if (!window.state.hasDealerLicense && window.state.balance >= LICENSE_COST) {
            window.state.balance -= LICENSE_COST;
            window.state.hasDealerLicense = true;
            this.logEvent(`Purchased Dealer License ($2,500)`, "text-amber-400");
            if (window.ui) {
                window.ui.updateUI();
                window.ui.showBusiness('dealer');
            }
        }
    },

    // The casino was removed. Hands back anything an older save was still holding.
    returnCasinoMoney() {
        const winnings = window.state.pendingPayout || 0;
        const hand = window.state.blackjack;
        const stake = hand?.active ? hand.bet || 0 : 0;
        window.state.pendingPayout = 0;
        window.state.blackjack = null;
        if (winnings > 0) this.addMoney(winnings);
        window.state.balance += stake; // the player's own money, so not earnings
    },

    pickCarTier(roll = Math.random()) {
        let total = 0;
        return CAR_TIERS.find(t => roll < (total += t.chance)) || CAR_TIERS[CAR_TIERS.length - 1];
    },

    getCarTier(car) {
        return CAR_TIERS.find(t => t.id === car.tier) || CAR_TIERS[0];
    },

    // Cars bought before classes existed only have the price paid
    getCarValue(car) {
        return car.value || car.buyPrice;
    },

    getDemand(car) {
        const demand = window.state.carDemand;
        return (demand && demand[this.getCarTier(car).id]) || 1;
    },

    getSalePrice(car) {
        return Math.round(this.getCarValue(car) * (1 + this.getCarTier(car).markup) * this.getDemand(car));
    },

    getRepairCost(car) {
        return Math.round(this.getCarValue(car) * REPAIR_RATE);
    },

    getInspectCost(car) {
        return Math.round(car.price * INSPECT_RATE);
    },

    // Milliseconds left on a saved wall-clock timer. A clock moved backwards cannot stretch it.
    getWaitLeft(until, length, now = Date.now()) {
        const left = (until || 0) - now;
        return left > 0 && left <= length ? left : 0;
    },

    updateCarDemand(now = Date.now()) {
        if (window.state.carDemand && this.getWaitLeft(window.state.demandNextAt, DEMAND_INTERVAL_MS, now)) return false;

        const demand = {};
        CAR_TIERS.forEach(t => {
            demand[t.id] = Math.round((DEMAND_MIN + Math.random() * (DEMAND_MAX - DEMAND_MIN)) * 100) / 100;
        });
        window.state.carDemand = demand;
        window.state.demandNextAt = now + DEMAND_INTERVAL_MS;
        return true;
    },

    browseAuctions(now = Date.now()) {
        if (this.getWaitLeft(window.state.nextAuctionAt, AUCTION_COOLDOWN_MS, now)) return;

        window.state.nextAuctionAt = now + AUCTION_COOLDOWN_MS;
        window.state.auctionCars = [this.rollCar(), this.rollCar(), this.rollCar()];
        this.refreshDealership();
    },

    pickCondition(roll = Math.random()) {
        let total = 0;
        return CAR_CONDITIONS.find(c => roll < (total += c.chance)) || CAR_CONDITIONS[CAR_CONDITIONS.length - 1];
    },

    // Cars from before conditions existed have none
    getCondition(car) {
        return CAR_CONDITIONS.find(c => c.id === car.condition) || null;
    },

    // The price, odometer and model of a car of this class in this condition
    describeCar(tier, condition) {
        const base = Math.floor(Math.random() * (tier.max - tier.min + 1)) + tier.min;
        const [low, high] = condition.km;
        const km = Math.round((low + Math.random() * (high - low)) / 100) * 100;
        const [name, icon] = tier.models[Math.floor(Math.random() * tier.models.length)];
        return { tier: tier.id, name, icon, condition: condition.id, km, value: Math.round(base * condition.worth) };
    },

    // A car for sale
    rollCar(tier = this.pickCarTier()) {
        const condition = this.pickCondition();
        const car = this.describeCar(tier, condition);
        return {
            id: Math.floor(Math.random() * 9000 + 1000),
            ...car,
            price: car.value,
            inspected: false,
            haggled: false,
            hasHiddenFault: Math.random() < tier.fault * condition.fault
        };
    },

    // Listings saved before classes existed lack the details needed to show them
    refreshAuction() {
        window.state.auctionCars = (window.state.auctionCars || []).filter(car => car.tier);
    },

    refreshDealership() {
        if (window.ui) {
            window.ui.renderGarage();
            window.ui.renderAuction();
            window.ui.updateUI();
        }
    },

    inspectCar(index) {
        const car = window.state.auctionCars && window.state.auctionCars[index];
        if (!car || car.inspected || car.condition === 'new') return; // almost new cars have no faults
        const cost = this.getInspectCost(car);
        if (window.state.balance < cost) return;

        window.state.balance -= cost;
        car.inspected = true;
        this.logEvent(`Inspected ${car.name}: ${car.hasHiddenFault ? 'engine fault' : 'no faults'}`, car.hasHiddenFault ? "text-red-400" : "text-emerald-400");
        this.refreshDealership();
    },

    haggleCar(index) {
        const car = window.state.auctionCars && window.state.auctionCars[index];
        if (!car || car.haggled) return;

        if (Math.random() < HAGGLE_CHANCE) {
            car.haggled = true;
            car.price = Math.round(car.price * (1 - HAGGLE_DISCOUNT));
            this.logEvent(`Haggled 10% off the ${car.name}`, "text-emerald-400");
        } else {
            window.state.auctionCars.splice(index, 1);
            this.logEvent(`The seller of the ${car.name} walked away`, "text-red-400");
            if (window.ui) window.ui.showToast(`The seller of the ${car.name} walked away.`);
        }
        this.refreshDealership();
    },

    getGarageSlots() {
        return window.state.garageSlots || 1;
    },

    getGarageExpansionCost() {
        const slots = this.getGarageSlots();
        return 10000 * Math.pow(5, slots - 1);
    },

    buyGarageExpansion() {
        const cost = this.getGarageExpansionCost();
        if (window.state.balance >= cost) {
            window.state.balance -= cost;
            window.state.garageSlots = (window.state.garageSlots || 1) + 1;
            this.logEvent(`Expanded Garage Capacity for ${this.money(cost)}`, "text-amber-400");
            this.refreshDealership();
        }
    },

    buyAuction(index) {
        const car = window.state.auctionCars && window.state.auctionCars[index];
        if (!window.state.dealerCars) window.state.dealerCars = [];
        if (window.state.carDealership) {
            window.state.dealerCars.push(window.state.carDealership);
            window.state.carDealership = null;
        }
        const slot = this.getFreeSlot();

        if (car && window.state.balance >= car.price && slot !== null) {
            window.state.balance -= car.price;
            this.logEvent(`Bought ${car.name} for $${car.price.toLocaleString()}`, "text-amber-400");

            window.state.dealerCars.push({ ...this.makeDealerCar(car), slot });

            // Remove car from auction list
            window.state.auctionCars.splice(index, 1);
            this.refreshDealership();
        }
    },

    // ---- Garage slots and their managers ----

    // Every car has a slot of its own and stays there. Cars from older saves get one here.
    assignSlots() {
        const cars = window.state.dealerCars || [];
        const taken = new Set(cars.map(car => car.slot).filter(Number.isInteger));
        let next = 0;
        cars.forEach(car => {
            if (Number.isInteger(car.slot)) return;
            while (taken.has(next)) next++;
            car.slot = next;
            taken.add(next);
        });
    },

    getCarInSlot(slot) {
        this.assignSlots();
        return (window.state.dealerCars || []).find(car => car.slot === slot) || null;
    },

    // Where a car the player buys goes, or null if the garage is full. Slots a manager is working come last.
    getFreeSlot() {
        if ((window.state.dealerCars || []).length >= this.getGarageSlots()) return null;
        const free = [...Array(this.getGarageSlots()).keys()].filter(slot => !this.getCarInSlot(slot));
        return free.find(slot => !this.getSlotManager(slot)?.on) ?? free[0] ?? null;
    },

    getSlotManager(slot) {
        return window.state.slotManagers?.[slot] || null;
    },

    getSlotManagerCost() {
        return SLOT_MANAGER_COST;
    },

    getSlotManagerCut() {
        return SLOT_MANAGER_CUT;
    },

    // A car a working manager is looking after
    isManagedCar(car) {
        return !!(car.byManager && this.getSlotManager(car.slot)?.on);
    },

    hireSlotManager(slot) {
        if (!window.state.hasDealerLicense || !(slot >= 0 && slot < this.getGarageSlots())) return;
        if (this.getSlotManager(slot) || !this.spend(SLOT_MANAGER_COST)) return;

        window.state.slotManagers = {
            ...window.state.slotManagers,
            [slot]: { on: true, buys: { common: true, rare: true, classic: false }, last: null, earned: 0, nextLookAt: 0 }
        };
        this.logEvent(`Hired a manager for garage slot ${slot + 1}`, "text-amber-400");
        this.refreshDealership();
    },

    toggleSlotManager(slot) {
        const manager = this.getSlotManager(slot);
        if (!manager) return;
        manager.on = !manager.on;
        this.refreshDealership();
    },

    toggleManagerClass(slot, tierId) {
        const manager = this.getSlotManager(slot);
        if (!manager || !CAR_TIERS.some(t => t.id === tierId)) return;
        manager.buys[tierId] = !manager.buys[tierId];
        this.refreshDealership();
    },

    // Finishes restoring, then lets the managers act. Only runs while the game is open.
    processDealer(now = Date.now()) {
        let changed = false;
        (window.state.dealerCars || []).forEach((car, index) => {
            if (car.status !== 'restoring') return;
            if (now >= car.restoreEndTime) {
                if (car.hasHiddenFault) {
                    car.status = 'needs_repair';
                    this.logEvent(`Hidden fault discovered in ${car.name}!`, "text-red-400");
                } else {
                    car.status = 'ready';
                }
                changed = true;
            } else if (window.ui?.isDealerOpen?.() && window.ui.updateCarProgressBar) {
                const timeLeftMs = car.restoreEndTime - now;
                const total = car.totalRestoreTimeMs || RESTORE_TIME_MS;
                window.ui.updateCarProgressBar(index, (timeLeftMs / 1000).toFixed(1), ((total - timeLeftMs) / total) * 100);
            }
        });
        if (this.processSlotManagers(now)) changed = true;
        if (changed) window.ui?.renderGarage();
    },

    // True when a manager did something the garage screen should show
    processSlotManagers(now) {
        let changed = false;
        Object.entries(window.state.slotManagers || {}).forEach(([key, manager]) => {
            if (!manager.on) return;
            const slot = Number(key);
            const car = this.getCarInSlot(slot);
            if (!car) changed = this.managerBuys(slot, manager, now) || changed;
            else if (car.byManager) changed = this.managerHandles(car, now) || changed;
        });
        return changed;
    },

    managerBuys(slot, manager, now) {
        if (slot >= this.getGarageSlots() || this.getFreeSlot() === null) return false;
        if (this.getWaitLeft(manager.nextLookAt, SLOT_MANAGER_LOOK_MS, now)) return false;

        const tiers = CAR_TIERS.filter(t => manager.buys[t.id]);
        if (!tiers.length) return false;
        let roll = Math.random() * tiers.reduce((total, t) => total + t.chance, 0);
        const tier = tiers.find(t => (roll -= t.chance) < 0) || tiers[tiers.length - 1];
        const car = this.rollCar(tier);

        if (car.price > window.state.balance * SLOT_MANAGER_SPEND_LIMIT) {
            manager.nextLookAt = now + SLOT_MANAGER_LOOK_MS;
            return true;
        }
        manager.nextLookAt = 0;
        window.state.balance -= car.price;
        window.state.dealerCars = [...(window.state.dealerCars || []),
            { ...this.makeDealerCar(car, now), slot, byManager: true }];
        this.logEvent(`Slot ${slot + 1} manager bought ${car.name} for ${this.money(car.price)}`, "text-amber-400");
        return true;
    },

    managerHandles(car, now) {
        const index = window.state.dealerCars.indexOf(car);
        if (car.status === 'needs_repair') {
            if (window.state.balance < this.getRepairCost(car)) return false;
            this.payForRepair(index, now);
            return true;
        }
        if (car.status !== 'ready') return false;
        if (this.getProfit(car, this.getSalePrice(car)) <= 0) return false; // waits for demand to improve

        const { share } = this.paySale(car);
        window.state.dealerCars.splice(index, 1);
        this.logEvent(`Slot ${car.slot + 1} manager sold ${car.name}: you made ${this.money(share)}`, "text-emerald-400");
        return true;
    },

    getProfit(car, price) {
        return price - (car.buyPrice ?? this.getCarValue(car)) - (car.repairPaid || 0);
    },

    // The manager takes their cut of the profit on a car they bought, whoever presses Sell
    getCutFrom(car, profit) {
        return car.byManager && profit > 0 ? Math.round(profit * SLOT_MANAGER_CUT * 100) / 100 : 0;
    },

    // Pays for a car at today's price. The caller takes it out of the garage.
    paySale(car) {
        const price = this.getSalePrice(car);
        const profit = this.getProfit(car, price);
        const cut = this.getCutFrom(car, profit);
        const share = profit - cut;
        window.state.balance += price - cut;
        this.recordTradeProfit(share);

        const manager = this.getSlotManager(car.slot);
        if (cut && manager) {
            manager.last = { share, cut };
            manager.earned += share;
        }
        return { price, share };
    },

    // A car just bought, going into the garage to be restored
    makeDealerCar(car, now = Date.now()) {
        return {
            tier: car.tier,
            name: car.name,
            icon: car.icon,
            condition: car.condition,
            km: car.km,
            value: car.value,
            buyPrice: car.price,
            totalRestoreTimeMs: RESTORE_TIME_MS,
            restoreEndTime: now + RESTORE_TIME_MS,
            status: 'restoring',
            hasHiddenFault: car.hasHiddenFault
        };
    },

    payForRepair(index, now = Date.now()) {
        if (!window.state.dealerCars || !window.state.dealerCars[index]) return;
        const car = window.state.dealerCars[index];
        const cost = this.getRepairCost(car);

        if (car.status === 'needs_repair' && window.state.balance >= cost) {
            window.state.balance -= cost;
            if (window.ui) window.ui.triggerBalancePulse('red');

            car.repairPaid = cost;
            car.totalRestoreTimeMs = REPAIR_TIME_EXTENSION_MS;
            car.restoreEndTime = now + REPAIR_TIME_EXTENSION_MS;
            car.status = 'restoring';
            car.hasHiddenFault = false;

            this.logEvent(`Paid $${cost.toLocaleString()} for Engine Repair`, "text-red-400");
            this.refreshDealership();
        }
    },

    sellCar(index) {
        if (!window.state.dealerCars || !window.state.dealerCars[index]) return;
        const car = window.state.dealerCars[index];

        if (car.status === 'ready') {
            const { price } = this.paySale(car);
            window.sound?.play('cash');
            window.state.carsSold = (window.state.carsSold || 0) + 1;
            if (car.tier === 'classic') window.state.classicsSold = (window.state.classicsSold || 0) + 1;
            if (this.getDemand(car) >= 1.2) window.state.hotSales = (window.state.hotSales || 0) + 1;
            this.countToday('carSale');
            this.logEvent(`Sold ${car.name} for $${price.toLocaleString()}`, "text-emerald-400");

            window.state.dealerCars.splice(index, 1);

            if (window.ui) window.ui.triggerBalancePulse('green');
            this.refreshDealership();
        }
    },

    // ---- Taxi Company ----

    getTaxiType(id) {
        return TAXI_CARS.find(t => t.id === id);
    },

    getTaxiCar(id) {
        return window.state.taxi?.cars.find(c => c.id === id);
    },

    getTaxiRate() {
        const cars = window.state.taxi?.cars || [];
        const perSecond = cars.filter(c => !c.broken).reduce((sum, c) => sum + this.getTaxiType(c.type).perSecond, 0);
        return perSecond * this.getPrestigeMultiplier();
    },

    // Takes the money if it is there
    spend(cost) {
        if (window.state.balance < cost) {
            if (window.ui) window.ui.showToast(`Not enough funds. Need ${this.money(cost - window.state.balance)} more.`);
            return false;
        }
        window.state.balance -= cost;
        return true;
    },

    refreshBusinessScreen() {
        if (window.ui) {
            window.ui.renderBusinesses();
            window.ui.updateUI();
        }
    },

    openTaxiCompany() {
        if (window.state.taxi || !this.spend(TAXI_OPEN_COST)) return;
        window.state.taxi = { fares: 0, spaces: TAXI_START_SPACES, dispatcher: false, cars: [], nextId: 1 };
        this.logEvent('Opened your Taxi Company', "text-amber-400");
        this.refreshBusinessScreen();
    },

    buyTaxi(typeId) {
        const taxi = window.state.taxi;
        const type = this.getTaxiType(typeId);
        if (!taxi || !type || taxi.cars.length >= taxi.spaces || !this.spend(type.price)) return;

        this.addTaxi(type.id);
        this.logEvent(`Bought a ${type.name} taxi`, "text-amber-400");
        this.refreshBusinessScreen();
    },

    addTaxi(typeId) {
        const taxi = window.state.taxi;
        taxi.cars.push({ id: taxi.nextId++, type: typeId, km: 0, broken: false });
    },

    // Runs with the capped frame time, so time away never counts
    processTaxi(ms) {
        const taxi = window.state.taxi;
        if (!taxi || !(ms > 0)) return;

        let earned = 0;
        let changed = false;
        const multiplier = this.getPrestigeMultiplier();

        taxi.cars = taxi.cars.filter(car => {
            if (car.broken) return true;
            const type = this.getTaxiType(car.type);
            const driveMs = Math.min(ms, Math.max(0, type.maxKm - car.km) / TAXI_KM_PER_MS);
            car.km += driveMs * TAXI_KM_PER_MS;
            earned += type.perSecond * (driveMs / 1000) * multiplier;

            if (car.km >= type.maxKm - 0.001) {
                changed = true;
                const message = `Your ${type.name} reached ${type.maxKm.toLocaleString('en-US')} km and was scrapped`;
                this.logEvent(message, "text-red-400");
                if (window.ui) window.ui.showToast(message);
                return false;
            }
            // The odds are given per minute, whatever the frame length
            if (Math.random() < 1 - Math.pow(1 - type.breakChance, driveMs / 60000)) {
                car.broken = true;
                changed = true;
                this.logEvent(`Your ${type.name} broke down`, "text-red-400");
                if (window.ui) window.ui.showToast(`Your ${type.name} broke down.`);
            }
            return true;
        });

        if (taxi.dispatcher) {
            // Added quietly: this runs every frame
            window.state.balance += earned;
            window.state.lifetimeEarnings += earned;
            this.updateRank();
        } else {
            taxi.fares += earned;
        }

        if (changed && window.ui) window.ui.renderBusinesses();
    },

    getTaxiRepairCost(car) {
        return Math.round(this.getTaxiType(car.type).price * TAXI_REPAIR_RATE);
    },

    repairTaxi(id) {
        const car = this.getTaxiCar(id);
        if (!car || !car.broken || !this.spend(this.getTaxiRepairCost(car))) return;
        car.broken = false;
        this.countToday('taxiRepair');
        this.logEvent(`Repaired your ${this.getTaxiType(car.type).name}`, "text-emerald-400");
        this.refreshBusinessScreen();
    },

    getTaxiSellValue(car) {
        const type = this.getTaxiType(car.type);
        return Math.round(type.price * TAXI_SELL_RATE * Math.max(0, 1 - car.km / type.maxKm));
    },

    sellTaxi(id) {
        const car = this.getTaxiCar(id);
        if (!car) return;
        const type = this.getTaxiType(car.type);
        this.ask({
            title: 'Sell this taxi?',
            message: `Sell your ${type.name} for about $${this.getTaxiSellValue(car).toLocaleString()}?`,
            yes: 'Sell'
        }, () => {
            // The car keeps driving while the question is open, and may even be scrapped
            const current = this.getTaxiCar(id);
            if (!current) return;

            const value = this.getTaxiSellValue(current);
            window.state.taxi.cars = window.state.taxi.cars.filter(c => c.id !== id);
            window.state.balance += value;
            window.sound?.play('cash');
            this.logEvent(`Sold your ${type.name} for ${this.money(value)}`, "text-emerald-400");
            this.refreshBusinessScreen();
        });
    },

    getTaxiSpaceCost() {
        return TAXI_SPACE_COST;
    },

    getDispatcherCost() {
        return DISPATCHER_COST;
    },

    getTaxiOpenCost() {
        return TAXI_OPEN_COST;
    },

    canExpandFleet() {
        return !!window.state.taxi && window.state.taxi.spaces < this.getMaxTaxiSpaces();
    },

    expandTaxiFleet() {
        if (!this.canExpandFleet() || !this.spend(TAXI_SPACE_COST)) return;
        window.state.taxi.spaces += 1;
        this.logEvent('Added a space to your taxi fleet', "text-amber-400");
        this.refreshBusinessScreen();
    },

    hireDispatcher() {
        const taxi = window.state.taxi;
        if (!taxi || taxi.dispatcher || !this.spend(DISPATCHER_COST)) return;
        taxi.dispatcher = true;
        this.logEvent('Hired a taxi dispatcher', "text-amber-400");
        this.collectFares();
        this.refreshBusinessScreen();
    },

    collectFares() {
        const taxi = window.state.taxi;
        if (!taxi || !(taxi.fares > 0)) return;
        const amount = taxi.fares;
        taxi.fares = 0;
        window.sound?.play('cash');
        this.countToday('collect');
        this.addMoney(amount);
        this.logEvent(`Collected ${this.money(amount)} in taxi fares`, "text-emerald-400");
        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
        }
    },

    // ---- Rental Properties ----

    getHomeType(id) {
        return HOME_TYPES.find(t => t.id === id);
    },

    getHome(id) {
        return window.state.rentals?.homes.find(h => h.id === id);
    },

    getTenantType(id) {
        return TENANT_TYPES.find(t => t.id === id);
    },

    getRentLevel(id) {
        return RENT_LEVELS.find(level => level.id === id);
    },

    getRentalOpenCost() {
        return RENTAL_OPEN_COST;
    },

    getAgentCost() {
        return AGENT_COST;
    },

    getMaxHomes() {
        return this.getPerkValue('fifthHome');
    },

    openRentals() {
        if (window.state.rentals || !this.spend(RENTAL_OPEN_COST)) return;
        const everyType = value => Object.fromEntries(HOME_TYPES.map(t => [t.id, value]));
        window.state.rentals = {
            rent: 0, agent: false, homes: [], nextId: 1, lastPayout: Date.now(),
            market: everyType(100), change: everyType(0), marketMs: 0
        };
        this.logEvent('Opened Rental Properties', "text-amber-400");
        this.refreshBusinessScreen();
    },

    // What a home of this type sells for today
    getHomePrice(typeId) {
        const percent = window.state.rentals?.market[typeId] ?? 100;
        return Math.round(this.getHomeType(typeId).price * percent / 100);
    },

    buyHome(typeId) {
        const rentals = window.state.rentals;
        if (!rentals || !this.getHomeType(typeId) || rentals.homes.length >= this.getMaxHomes()) return;
        if (!this.spend(this.getHomePrice(typeId))) return;

        this.addHome(typeId);
        this.logEvent(`Bought a ${this.getHomeType(typeId).name}`, "text-amber-400");
        this.refreshBusinessScreen();
    },

    // A new home has applicants ready at once
    addHome(typeId) {
        const rentals = window.state.rentals;
        rentals.homes.push({
            id: rentals.nextId++, type: typeId, condition: 100, rentLevel: 'fair',
            tenant: null, late: false, minuteMs: 0, applicants: this.makeApplicants(), waitUntil: null
        });
    },

    // Different people of different types
    makeApplicants() {
        const types = TENANT_TYPES.map(t => t.id);
        while (types.length > APPLICANT_COUNT) types.splice(Math.floor(Math.random() * types.length), 1);
        const names = [...TENANT_NAMES];
        return types.map(type => ({ name: names.splice(Math.floor(Math.random() * names.length), 1)[0], type }));
    },

    chooseTenant(homeId, index) {
        const home = this.getHome(homeId);
        const applicant = home?.applicants?.[index];
        if (!applicant || home.tenant) return;

        home.tenant = { name: applicant.name, type: applicant.type };
        home.applicants = null;
        this.countToday('moveIn');
        home.minuteMs = 0;
        home.late = Math.random() < this.getTenantType(applicant.type).lateChance;
        this.logEvent(`${applicant.name} moved into your ${this.getHomeType(home.type).name}`, "text-emerald-400");
        if (window.ui?.businessScreen === 'tenants') window.ui.showBusiness('rentals');
        else this.refreshBusinessScreen();
    },

    setRentLevel(homeId, levelId) {
        const home = this.getHome(homeId);
        if (!home || !this.getRentLevel(levelId)) return;
        home.rentLevel = levelId;
        this.refreshBusinessScreen();
    },

    // Each point of damage takes a little off the rent
    getConditionFactor(home) {
        return 1 - (100 - home.condition) * RENT_LOST_PER_DAMAGE;
    },

    // Rent a second from this kind of tenant, when they are paying
    getRentFor(home, tenantTypeId, levelPay = this.getRentLevel(home.rentLevel).pay) {
        return this.getHomeType(home.type).rent * this.getTenantType(tenantTypeId).pay * levelPay
            * this.getConditionFactor(home) * this.getPrestigeMultiplier() * (1 + this.getSetBonus('Homes'));
    },

    getHomeRate(home) {
        if (!home.tenant || home.late) return 0;
        return this.getRentFor(home, home.tenant.type);
    },

    getRentRate() {
        return (window.state.rentals?.homes || []).reduce((sum, home) => sum + this.getHomeRate(home), 0);
    },

    // While away, High counts as Fair and late payers pay their average
    getAwayRentRate() {
        return (window.state.rentals?.homes || []).filter(home => home.tenant).reduce((sum, home) => {
            const levelPay = Math.min(this.getRentLevel(home.rentLevel).pay, this.getRentLevel('fair').pay);
            const paid = 1 - this.getTenantType(home.tenant.type).lateChance;
            return sum + this.getRentFor(home, home.tenant.type, levelPay) * paid;
        }, 0);
    },

    // Rent by the wall clock, like shop income. Returns what the caller still has to hand over.
    settleRent(now) {
        const result = { managed: 0, away: 0, gap: 0 };
        const rentals = window.state.rentals;
        if (!rentals) return result;

        const gap = now - rentals.lastPayout;
        rentals.lastPayout = now;
        if (!(gap > 0)) return result;

        if (gap <= AWAY_GRACE_MS) {
            const earned = this.getRentRate() * gap / 1000;
            if (rentals.agent) result.managed = earned;
            else rentals.rent += earned;
        } else {
            const reducedMs = Math.min(gap, this.getAwayCapMs()) - AWAY_GRACE_MS;
            result.away = this.getAwayRentRate() * (AWAY_GRACE_MS + reducedMs * this.getAwayRate()) / 1000;
            if (result.away > 0) result.gap = gap;
        }
        return result;
    },

    // Prices, wear and tenants. Runs with the capped frame time, so time away never counts.
    processRentals(ms, now = Date.now()) {
        const rentals = window.state.rentals;
        if (!rentals || !(ms > 0)) return;
        let changed = false;

        rentals.marketMs += ms;
        if (rentals.marketMs >= HOME_MARKET_MS) {
            rentals.marketMs -= HOME_MARKET_MS;
            this.updateHomeMarket();
            changed = true;
        }

        rentals.homes.forEach(home => {
            if (home.tenant) {
                if (this.processTenant(home, ms, now)) changed = true;
            } else if (!home.applicants && !this.getApplicantWait(home, now)) {
                home.applicants = this.makeApplicants();
                home.waitUntil = null;
                changed = true;
            }
        });

        if (changed) window.ui?.renderBusinesses();
    },

    // Returns true when the screen needs redrawing
    processTenant(home, ms, now) {
        const tenant = this.getTenantType(home.tenant.type);
        const level = this.getRentLevel(home.rentLevel);
        let changed = false;

        home.condition = Math.max(0, home.condition - tenant.wear * ms / 60000);
        home.minuteMs += ms;
        if (home.minuteMs >= 60000) {
            home.minuteMs -= 60000;
            const late = Math.random() < tenant.lateChance;
            changed = late !== home.late;
            home.late = late;
        }

        // The odds are given per minute, whatever the frame length
        const chance = level.leaveChance / tenant.stay;
        if (Math.random() < 1 - Math.pow(1 - chance, ms / 60000)) {
            const message = `${home.tenant.name} left your ${this.getHomeType(home.type).name}`;
            home.tenant = null;
            home.late = false;
            home.waitUntil = now + level.waitMs;
            this.logEvent(message, "text-red-400");
            window.ui?.showToast(message);
            changed = true;
        }
        return changed;
    },

    updateHomeMarket() {
        const rentals = window.state.rentals;
        HOME_TYPES.forEach(({ id }) => {
            const step = Math.floor(Math.random() * (HOME_MARKET_STEP * 2 + 1)) - HOME_MARKET_STEP;
            const before = rentals.market[id];
            rentals.market[id] = Math.min(HOME_MARKET_MAX, Math.max(HOME_MARKET_MIN, before + step));
            rentals.change[id] = rentals.market[id] - before;
        });
    },

    // Milliseconds until an empty home has applicants again
    getApplicantWait(home, now = Date.now()) {
        const longest = Math.max(...RENT_LEVELS.map(level => level.waitMs));
        return this.getWaitLeft(home.waitUntil, longest, now);
    },

    collectRent() {
        const rentals = window.state.rentals;
        if (!rentals || !(rentals.rent > 0)) return;
        const amount = rentals.rent;
        rentals.rent = 0;
        window.sound?.play('cash');
        this.countToday('collect');
        this.addMoney(amount);
        this.logEvent(`Collected ${this.money(amount)} in rent`, "text-emerald-400");
        if (window.ui) {
            window.ui.triggerBalancePulse('green');
            window.ui.updateUI();
        }
    },

    hireAgent() {
        const rentals = window.state.rentals;
        if (!rentals || rentals.agent || !this.spend(AGENT_COST)) return;
        rentals.agent = true;
        this.logEvent('Hired a property agent', "text-amber-400");
        this.collectRent();
        this.refreshBusinessScreen();
    },

    // The whole points shown on screen, so a fresh repair does not read 99% a moment later
    getConditionPercent(home) {
        return Math.ceil(home.condition);
    },

    getHomeRepairCost(home) {
        return Math.round(this.getHomeType(home.type).repair * (100 - this.getConditionPercent(home)) / 100);
    },

    repairHome(id) {
        const home = this.getHome(id);
        if (!home) return;
        const cost = this.getHomeRepairCost(home);
        if (!cost || !this.spend(cost)) return;
        home.condition = 100;
        this.logEvent(`Repaired your ${this.getHomeType(home.type).name}`, "text-emerald-400");
        this.refreshBusinessScreen();
    },

    // Today's price, less the agent's fee and the repairs the buyer will need
    getHomeSellValue(home) {
        return Math.round(this.getHomePrice(home.type) * (1 - HOME_SELL_FEE)) - this.getHomeRepairCost(home);
    },

    sellHome(id) {
        const home = this.getHome(id);
        if (!home) return;
        const { name } = this.getHomeType(home.type);
        const leaving = home.tenant ? ' Your tenant will leave.' : '';
        this.ask({
            title: 'Sell this home?',
            message: `Sell your ${name} for about $${this.getHomeSellValue(home).toLocaleString('en-US')}?${leaving}`,
            yes: 'Sell'
        }, () => {
            // Prices and condition keep moving while the question is open
            const current = this.getHome(id);
            if (!current) return;

            const value = this.getHomeSellValue(current);
            window.state.rentals.homes = window.state.rentals.homes.filter(h => h.id !== id);
            // Not counted as earnings, so buying and selling cannot farm Prestige
            window.state.balance += value;
            window.sound?.play('cash');
            this.logEvent(`Sold your ${name} for ${this.money(value)}`, "text-emerald-400");
            this.refreshBusinessScreen();
        });
    },

    // ---- Lifestyle ----

    getLifestyleSpent() {
        return LIFESTYLE_ITEMS.reduce((sum, item) => sum + item.price * (window.state.lifestyle?.[item.id] || 0), 0);
    },

    getLifestyleLevel() {
        const spent = this.getLifestyleSpent();
        const current = LIFESTYLE_LEVELS.filter(level => spent >= level.from).pop();
        const next = LIFESTYLE_LEVELS.find(level => level.from > spent);
        return {
            name: current.name,
            next: next ? next.name : null,
            remaining: next ? next.from - spent : 0,
            progress: next ? (spent - current.from) / (next.from - current.from) : 1
        };
    },

    buyLifestyle(id) {
        const item = LIFESTYLE_ITEMS.find(x => x.id === id);
        if (!item || (window.state.lifestyle?.[id] && !item.repeatable)) return;
        if (window.state.balance < item.price) {
            this.spend(item.price); // shows how much more is needed
            return;
        }

        this.ask({
            title: `Buy ${item.name}?`,
            message: `It costs $${item.price.toLocaleString('en-US')}. There are no refunds.`,
            yes: 'Buy'
        }, () => {
            if (window.state.lifestyle?.[id] && !item.repeatable) return;
            if (!this.spend(item.price)) return;

            window.state.lifestyle = { ...window.state.lifestyle, [id]: (window.state.lifestyle?.[id] || 0) + 1 };
            this.logEvent(`Treated yourself: ${item.name}`, "text-fuchsia-400");
            if (window.ui) {
                window.ui.renderLifestyle();
                window.ui.showToast(`Enjoy your ${item.name.toLowerCase()}!`, 'good');
                window.ui.updateUI();
            }
        });
    },

    // Saved as "off", so older saves keep paying tax. Prestige leaves the choice alone.
    taxesOn() {
        return !window.state.taxesOff;
    },

    toggleTaxes() {
        window.state.taxesOff = this.taxesOn();
        window.ui?.renderProfile();
        window.saveGame();
    },

    startGameLoop() {
        let lastFrameTime = performance.now();

        const loop = (currentTime) => {
            const deltaTime = Math.min(currentTime - lastFrameTime, MAX_FRAME_MS);
            lastFrameTime = currentTime;

            // Optional safeguard
            if (!window.state) return;

            // Operations & Taxes. Held at zero while off, so switching back on starts a fresh minute.
            timeSinceLastTax = this.taxesOn() ? timeSinceLastTax + deltaTime : 0;
            if (timeSinceLastTax >= TAX_INTERVAL_MS) {
                timeSinceLastTax = 0;
                const taxable = window.state.balance - TAX_FREE_AMOUNT;
                if (taxable > 0) {
                    const tax = taxable * TAX_RATE;
                    window.state.balance -= tax;
                    this.logEvent(`Tax paid: ${this.money(tax)}`, "text-red-400");
                }
            }

            // Market Update
            timeSinceLastMarketUpdate += deltaTime;
            if (timeSinceLastMarketUpdate >= MARKET_UPDATE_MS) {
                timeSinceLastMarketUpdate -= MARKET_UPDATE_MS;
                this.updateMarketPrices();
                if (window.state.activeTab === 'invest' && window.ui) window.ui.renderMarket();
            }

            // Dividends
            timeSinceLastDividend += deltaTime;
            if (timeSinceLastDividend >= DIVIDEND_INTERVAL_MS) {
                timeSinceLastDividend -= DIVIDEND_INTERVAL_MS;
                const portValue = this.getPortfolioValue();
                if (portValue > 0) {
                    const div = portValue * DIVIDEND_RATE;
                    this.addMoney(div);
                    this.logEvent(`Stock Dividend Paid: $${div.toFixed(2)}`, "text-emerald-400");
                    if (window.ui) {
                        window.ui.showToast(`Dividend: +$${div.toFixed(2)}`, 'good');
                        window.ui.triggerBalancePulse('green');
                    }
                }
            }

            // Accrue Passive Income internally
            this.processBusinessIncome();
            this.processTaxi(deltaTime);
            this.processRentals(deltaTime);
            this.checkGoal();
            this.checkDaily();
            this.checkBadges();

            // Sync visual progress bars for businesses that produce income
            const incomePerSecond = this.getPassiveIncome();
            if (incomePerSecond > 0) {
                timeSinceLastIncome += deltaTime;
                if (timeSinceLastIncome >= 1000) timeSinceLastIncome -= 1000;

                if (window.ui && window.ui.updateBusinessProgressBars) {
                    const progressPercent = (timeSinceLastIncome / 1000) * 100;
                    window.ui.updateBusinessProgressBars(progressPercent);
                }
            } else {
                if (window.ui && window.ui.updateBusinessProgressBars) {
                    window.ui.updateBusinessProgressBars(0);
                }
            }

            if (window.ui) window.ui.syncVisualsSilently();

            if (this.updateCarDemand() && window.ui?.isDealerOpen?.()) {
                window.ui.renderGarage();
            }

            this.processDealer();

            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
};

window.logic = logic;
window.BUSINESS_DATA = BUSINESS_DATA;
window.MARKET_DATA = MARKET_DATA;
window.CAR_TIERS = CAR_TIERS;
window.TAXI_CARS = TAXI_CARS;
window.PERKS = PERKS;
window.HOME_TYPES = HOME_TYPES;
window.TENANT_TYPES = TENANT_TYPES;
window.RENT_LEVELS = RENT_LEVELS;
window.LIFESTYLE_ITEMS = LIFESTYLE_ITEMS;
window.stockPrices = stockPrices;
window.stockHistory = stockHistory;
window.stockTrails = stockTrails;
