# Goals and Prestige Perks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give players a next goal to aim for, and make each Prestige pay Empire Stars that buy lasting perks.

**Architecture:** Rules and constants go in `logic.js`; new saved fields sit on the existing state object and are read
with defaults, so older saves need no migration step. Screens follow the existing Vault and Stats patterns.

**Tech Stack:** Plain HTML, CSS and JavaScript; `node --test` with `tests/harness.js`.

**Spec:** `docs/superpowers/specs/2026-11-29-goals-prestige-design.md`

## Global Constraints
- Phone first: every new screen fits 320×568; tapped things are at least 44px; yellow is the main action.
- Change `window.state` in place, never replace it.
- Bump `?v=` on the four script tags to 25. No new script files.
- Prices and rewards are exactly those in the spec.
- No commits: the owner commits only on request.

## Review Focus
1. An older save with past Prestiges gets 3 stars for each, once, also after the next Prestige.
2. A double tap on Claim pays once.
3. A goal met and then lost (tenant leaves, taxi scrapped) can still be claimed.
4. Buying a perk at its top level, or without enough stars, changes nothing.
5. Earnings that change while the Prestige question is open decide the stars paid.

---

### Task 1: Goal rules
**Files:** Modify `logic.js`; Test `tests/goals.test.js`
**Produces:** `GOALS` (12 entries `{id, name, cash?, stars?, target, count(state)}`); `logic.checkGoal()` returns
`{number, total, name, cash, stars, have, target, met}` or `null` after goal 12 and latches `state.goalMet`;
`logic.claimGoal()`; saved fields `goalsClaimed`, `goalMet`, `carsSold`.

- [ ] Tests: goal 1 is "Tap 20 times" paying $80; claim pays once and moves on; unmet claim does nothing; each of the
  12 conditions; a latched goal stays claimable; goal 12 pays 3 stars; `null` afterwards; Prestige keeps claimed goals
- [ ] Run `node --test tests/goals.test.js`, expect failures
- [ ] Implement; `sellCar` counts `carsSold`; the game loop calls `checkGoal()`
- [ ] Run all tests, expect pass

### Task 2: Goal card on the Vault
**Files:** Modify `index.html` (`#goalCard` under `#workBtn`), `ui.js`; Test `tests/goals.test.js`
**Consumes:** Task 1. **Produces:** `ui.renderGoal()`, called from `syncVisualsSilently`; it rebuilds the card only
when the goal or its met state changes and otherwise updates `#goalText` and `#goalBar`.

- [ ] Tests: card shows name, reward, "N of 12", disabled "Not yet" then "Claim"; hidden after goal 12; unchanged
  frames do not rebuild it
- [ ] Fail, implement, pass

### Task 3: Empire Stars and perk rules
**Files:** Modify `logic.js`; Test `tests/perks.test.js`
**Produces:** `PERKS`; `logic.getStars()`, `getStarsForRestart()` = `floor(3 * sqrt(lifetime / 1e6))`,
`getPerkLevel(id)`, `getPerkValue(id)`, `getPerkCost(id)` (`null` at the top), `buyPerk(id)`, `getAwayCapMs()`,
`getAwayRate()`, `getMaxTaxiSpaces()`, `getMaxHomes()`; saved fields `stars`, `perks`.

| id | name | costs | values (level 0 first) |
|---|---|---|---|
| headStart | Head start | 1, 3, 6 | $0, $5k, $25k, $100k |
| longShift | Long shift | 2, 4, 6 | 2, 4, 6, 8 hours |
| nightManager | Night manager | 3, 8 | 25%, 35%, 50% |
| goldenTouch | Golden touch | 2, 5 | 5%, 7.5%, 10% |
| taxiSpace | Extra taxi space | 6 | 6, 7 |
| fifthHome | Fifth home | 10 | 4, 5 |
| brand | Brand power | 4 + 2 × level, no limit | +2% income per level |

- [ ] Tests: stars for $1M, $4M, $25M; past Prestiges; every perk's effect on the figure it changes; Review Focus 1, 4, 5
- [ ] Fail, implement, pass. Brand power adds to `getPrestigeMultiplier()`

### Task 4: Stats card and perk screen
**Files:** Modify `index.html` (`#profileHome`, `#perkScreen`, `#perkShopBtn`, `#prestigeLoses`, `#awayNote`,
`i-star` symbol), `ui.js`; Test `tests/perks.test.js`
**Consumes:** Task 3. **Produces:** `ui.showPerks()`, `ui.closePerks()`, `ui.renderPerks()`.

- [ ] Tests: locked and unlocked Prestige wording; shop button shows stars; perk cards with level, effect, price and
  "Top level"; back button and tab changes close the screen; the welcome-back note follows the perks
- [ ] Fail, implement, pass

### Task 5: Higher ranks
**Files:** Modify `logic.js`; Test `tests/perks.test.js`

- [ ] Test: $10M Industry Giant, $100M Global Magnate, $1B Empire Legend; fail, implement, pass

### Task 6: Phone check and notes
**Files:** Modify `tests/layout-check.js` (perk screen, goal card), `HANDOFF.md`, the spec's status line

- [ ] Layout check returns no problems at 320×568, 360×640, 375×812, 812×375, 1280×800
- [ ] Play through in the browser: claim a goal, Prestige, buy a perk, reload
