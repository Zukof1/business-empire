# Business Empire: handoff

Written 27 November 2026, at the end of a long session. Check anything important against the code.

## Start here

- **Project:** `C:\Users\faizy\.gemini\antigravity\scratch\business-empire`, a phone-first idle business game in plain HTML, CSS and JavaScript.
- **Repo:** `https://github.com/Zukof1/business-empire.git`, branch `main`.
- **Live site:** `https://business-empire-ashy.vercel.app/`. Check that it shows the latest push (the script tags should read the current `?v=` number).
- **Committed and pushed:** items 1 to 11 below and the tax switch on Stats, to `main`. The large photo originals were left out.
- **Confirmed on the owner's iPhone (2026-11-27):** restoring a backup code works. It first failed because the phone pasted `BE1:` as `be1:`; both are accepted from `v=23`.
- Do not commit or push unless the owner asks; suggesting a commit early is sensible.
- **Added 2026-11-29, committed and pushed:** economy and screen fixes from the review (taps, tax, shares, trading profit, car demand, rough tenants, Prestige card, pinch zoom, reduced motion), then Goals, Empire Stars, perks and three higher ranks.
- **Also added 2026-11-29, committed and pushed:** sound with a switch on Stats (`sound.js`), offline play (`sw.js`), and the Daily release (`daily.js`): tasks, streak, deal, Lifestyle set bonuses and achievements. Scripts were pushed at `v=28`. After testing in a browser, unregister the service worker and clear its cache.
- **Sound fix (2026-11-29):** the owner reported no sound on the phone. `sound.js` now restarts audio the phone reports as "interrupted", and scripts are at `v=29`. Pushed, and the owner confirmed on 2026-11-29 that sound works on their phone. iPhone silent mode also mutes the game.
- **On branch `feat/slot-managers`, not merged or pushed (2026-11-29):** car condition, odometers and a manager for each garage slot. Scripts are at `v=30`. Checked in a desktop browser at phone sizes, not on a real phone; earnings are only roughly simulated.
- **Long-term plan:** the owner wants weeks of play. Releases C to E are listed in `docs/superpowers/specs/2026-11-29-goals-prestige-design.md`; each needs rules and a mockup approved first.
- **Tests:** `node --test tests/*.test.js` gave **364 passing** (Node 24).
- **Not done:** only restoring a backup and sound have been confirmed on a real phone, and pacing has not been played through.

## What was built

1. **Bug fixes:** saving and loading (it never worked before), Blackjack, phone layout, Prestige button, balance colour, `$$` text, roulette image sizes.
2. **Idle earnings, managers, milestones, a deeper dealership and a fairer casino.**
3. **Full redesign:** our own stylesheet replaced Tailwind. Price charts and rank progress added.
4. **Vault dashboard** with per-business screens and **Start a business**.
5. **Capped Retail Shop** and a **Taxi Company**.
6. **Car Dealership** moved from a tab into the Vault; a **Lifestyle** tab took its place.
7. **Photos** for dealer cars, taxis and all Lifestyle items.
8. **In-game confirm box** replacing browser pop-ups.
9. **Rental Properties.**
10. **Casino removed**, "for now" in the owner's words; nothing took its place. The casino is in commit `65fad07` if it is wanted back. Older saves get unpaid winnings and unfinished Blackjack bets returned on load; a bought casino pass is not refunded.
11. **Backup codes** on Stats, a request for protected storage, and a **Home Screen app** named Empire with a coin icon. Design in `docs/superpowers/specs/2026-11-27-backup-design.md`.

Designs and plans for items 2, 3, 5, 6 and 9 are in `docs/superpowers/specs/` and `docs/superpowers/plans/`. Where an older document disagrees with a newer one or with the code, the code is current.

## Files

| File | Holds |
|---|---|
| `index.html` | All screens, the inline SVG icon sprite, modals, script tags |
| `styles.css` | Design tokens and components |
| `state.js` | Game state, save, load, autosave, hard reset |
| `logic.js` | Rules and constants (constants are at the top) |
| `ui.js` | Rendering, navigation, confirm box |
| `threeRender.js` | Gold particle background |
| `sound.js` | Sounds made in the browser, and the buzz |
| `sw.js` | Offline copy of the game, network first |
| `daily.js` | Daily tasks, streak, deal, set bonuses and achievements; adds to `logic`. The test harness loads it with `logic.js` |
| `tests/harness.js` | Loads the game scripts into a Node `vm` context with a small browser stand-in |
| `tests/layout-check.js` | Browser layout check |
| `.vercelignore` | Notes and tests kept off the live site |
| `manifest.webmanifest`, `Assets/icons` | Home Screen app name and icons |
| `Assets/cars`, `Assets/lifestyle` | Large originals, **not loaded by the game** |
| `Assets/cars-web`, `Assets/lifestyle-web` | Small copies the game loads |

## Rules of the code

- `window.state` and the `state` variable in `state.js` must stay **the same object**. Load with `Object.assign`, never by replacing it.
- Do not add script files without updating `buildBundle.js`, which lists them by name.
- Bump the `?v=` number on the six script tags when scripts change (currently `v=30`).
- Ask before risky actions with `logic.ask({title, message, yes, danger}, action)`. Never call `confirm()` directly. Re-check conditions inside the action, because the game keeps running while the box is open.
- Time rules: wall-clock timestamps for auctions, demand, shop earnings, rent and applicant waits; taxis, home wear, departures and home prices use the frame time, capped at 1 second, so they never run while the game is away.
- Element ids are used by tests and by per-frame updates. Rename with care.
- Tapped things are "chunky" buttons, at least 44px. Yellow is the main action, green upgrade or sell, red loss or reset. One blue balance panel per screen. Light blue backgrounds. Fonts are Baloo 2 and Archivo.
- Files mix line endings and Git warns about CRLF. Keep each file's existing endings when editing by script.

## Current game rules

| Area | Rules |
|---|---|
| Retail Shop | Up to 3, level 10 maximum, $2 a second per level, upgrade costs $100 × level. Manager costs 10 × base price |
| Hidden businesses | Tech Startup, Real Estate Firm and Mega Corporation cannot be started. Ones already in a save keep working, with milestones at levels 5, 10, 15, 20 |
| Time away | First minute at full speed, then 25%, counted up to 2 hours. Shops and older businesses, not taxis. Shown on a welcome-back screen |
| Taxi Company | $10,000. Hatchback $4k, $15/s, 100k km; sedan $20k, $40/s, 300k km; luxury $80k, $200/s, 150k km. 12,500 km a minute. Breakdown odds per minute 20%, 5%, 10%. Repair 10% of price. 3 spaces up to 6 at $25k. Dispatcher $25k |
| Rental Properties | $150,000, up to 4 homes. Studio $40k, $60/s; house $150k, $250/s; villa $600k, $1,100/s. Four tenant types, Low/Fair/High rent, wear and repairs, prices 80% to 125%, 10% selling fee, $100k agent. Full rules in the design document |
| Car Dealership | $2,500 license. Common, Rare and Classic cars, inspect 5%, one 50/50 haggle for 10% off, demand 60% to 130% each minute, repair 20%, 30 second auction wait. Cars have a condition (Poor, Fair, Good, Like new: price x0.6, 0.85, 1.1, 1.5; fault chance x2, 1.3, 0.7, 0) and an odometer. Each garage slot can hire a manager: $5,000, keeps 25% of the profit on cars they buy, works only while the game is open. Full rules in `docs/superpowers/specs/2026-11-29-slot-managers-design.md` |
| Lifestyle | 12 items in Style, Homes, Toys, Experiences; experiences repeat; kept through prestige; earns nothing |
| Prestige | Needs $1M earned in the run and adds +10% income. All-time earnings are worth 3 × √(total ÷ $1M) Empire Stars, rounded down; a restart pays only the newly reached ones. Older saves count $1M per past Prestige |
| Perks | Bought with stars, kept for good: Head start, Long shift, Night manager, Golden touch, Extra taxi space, Fifth home, Brand power. Prices in `PERKS`. They change the away, tap, fleet and home limits listed above. Saves from before stars get 3 per past Prestige |
| Goals | 12, one at a time on the Vault, each paid once ever. Car sales are counted only from this version on |
| Ranks | Up to $1M as before, then $10M, $100M and $1B |
| Daily | Starts with the first business. 3 tasks, each paying 3 minutes of earnings (at least $200); claiming all adds a streak day; every 7th pays 2 stars. One deal a day. Setting the clock back unlocks nothing |
| Lifestyle sets | Style: taps +25%. Homes: rent +5%. Toys: away speed +5 points. Experiences: income +2% |
| Achievements | 16, each paying 1 star once. List in `BADGES` in `daily.js` |
| Backup | A `BE1:` code holding the whole save. Restoring asks first, pays nothing for the time since, and refuses codes containing markup |
| Taxes | 0.5% a minute of play, only on money above $100,000. No pop-up. A switch on Stats turns them off; on by default, kept through prestige |
| Tapping | $1 plus 5% of the per-second earnings; the Prestige bonus counts once |
| Shares | Dividends 0.1% every 2 minutes. A share under 10% of its starting price is sold at that price and listed afresh |
| Trading profit | Profit from cars and shares counts towards rank and Prestige; earlier losses must be won back first. Home sales do not count |

Exact values are the constants at the top of `logic.js`.

## Checking in the browser

1. Create `.claude/launch.json` with a server named `game`: `python -m http.server 8765 --bind 127.0.0.1`. Start it with the preview tool and **delete the file afterwards**.
2. The browser caches files. Re-fetch changed files with `{cache: 'reload'}` and reload.
3. At each size run `eval(await (await fetch('/tests/layout-check.js',{cache:'no-store'})).text())`. An empty `problems` list passes. Sizes used: 320×568, 360×640, 375×812, 812×375, 1280×800.
4. The check changes game state. Clear `localStorage` afterwards.
5. Screenshots can catch animations mid-way; confirm colours and highlights from the DOM if one looks wrong.

## Photos

The owner makes them in Gemini from prompts we write and saves them under the names we give. Check them for logos, lettering and sparkle marks. Then make 640px-wide JPEG copies (quality 78, optimised, progressive) in the matching `-web` folder with Pillow, leaving originals untouched. The resize script was temporary and may be gone. The roadster copy also has the blue number-plate strip painted out, so keep that copy if regenerating the others. Some Lifestyle originals are WebP data with a `.jpg` name. Photo names: car map in `ui.js` (`CAR_PHOTOS`), `taxi-<type>.jpg`, `<lifestyle id>.jpg`.

## Next work

- **Home photos:** the homes borrow Lifestyle pictures. Prompts are in `docs/home-photo-prompts.md`; once the owner has saved them in `Assets/homes/`, make `Assets/homes-web/` copies and change `HOME_PHOTOS` in `ui.js`.
- **App Studio**, chosen by the owner after Rental Properties. Idea only: choose projects, hire developers, gamble on launches. Needs a design and approval first.

## Open issues

- A patient seller can still always profit on a faultless car by waiting for good demand; a quick sale can now lose.
- `run.bat` opens a missing `expo-app` folder. The owner chose to leave it. `hustler-empire` next door is a separate app.
- `buildBundle.js` embeds only the PNGs at the top of `Assets/`, so car and Lifestyle photos would be missing from a bundle.
- Several generated pictures closely resemble real products (cars, watches). Matters if the game is sold.
- No `.gitignore`, and `node_modules` is committed. Decide whether the large photo originals belong in a commit.
- `README.md`, `test_biz.js` and `test_biz2.js` are out of date.
- Offline play needs one online visit first. Photos are kept only once they have been seen.

## GitHub access

A token was stored in the remote URL. It was removed from the URL, and the only active classic token on the account was deleted. GitHub does not show token values, so it could not be matched for certain.
## Working with the owner

- Show options or mockups for look-and-feel choices, and agree rules and prices before building a feature.
- Explain in plain language and keep it short.
- The owner likes to see things on screen, and said "build it" once a short design looked right.
