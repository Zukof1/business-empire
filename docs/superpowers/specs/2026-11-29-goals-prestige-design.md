# Goals and Prestige perks: proposed design

Status: **approved in chat and built** (2026-11-29). The later releases are not built.

## Intent
The owner wants players to keep coming back for weeks. Today a new player gets no direction, and Prestige gives only
+10% income for wiping everything. This release adds a next goal to aim for and makes each restart buy something.

Not wanted: new chores while the game is away, or rewards that can be farmed by restarting over and over.

## Goals
One goal shows on the Vault at a time. When it is done, the player taps Claim. Goals already met in an older save can
be claimed at once. Each goal pays once ever, so Prestige does not repeat them.

| # | Goal | Reward |
|---|---|---|
| 1 | Tap 20 times | $80 |
| 2 | Open a Retail Shop | $50 |
| 3 | Get a shop to level 3 | $200 |
| 4 | Hire a shop manager | $500 |
| 5 | Own 3 shops | $1,000 |
| 6 | Sell your first car | $1,500 |
| 7 | Open the Taxi Company | $2,000 |
| 8 | Own 2 taxis | $4,000 |
| 9 | Hire a dispatcher | $5,000 |
| 10 | Open Rental Properties | $20,000 |
| 11 | Move in your first tenant | $10,000 |
| 12 | Prestige for the first time | 3 Empire Stars |

## Empire Stars
- Prestige still needs $1M earned and still adds +10% income.
- It now also pays stars. All the money ever earned, over every run, is worth 3 × the square root of
  (total ÷ $1M) stars, rounded down: $1M is 3, $4M is 6, $25M is 15. A restart pays only what the total has newly
  reached, so four runs of $1M pay the same 6 as one run of $4M. Stats shows how much more earns the next star.
  (Changed the same day: counting each run by itself paid more for quick restarts.)
- A later restart can pay 0 stars. The +10% income is still paid for every restart.
- Older saves do not record past earnings, so $1M is assumed for each past Prestige.
- Players who have already prestiged get 3 stars for each time.
- Stars and perks are kept through every Prestige.

| Perk | Effect | Cost in stars, per level |
|---|---|---|
| Head start | Begin each run with $5k, $25k, $100k | 1, 3, 6 |
| Long shift | Time away counts up to 4, 6, 8 hours (now 2) | 2, 4, 6 |
| Night manager | Away speed 35%, 50% (now 25%) | 3, 8 |
| Golden touch | Taps take 7.5%, 10% of earnings per second (now 5%) | 2, 5 |
| Extra taxi space | Fleet limit 7 (now 6) | 6 |
| Fifth home | Home limit 5 (now 4) | 10 |
| Brand power | +2% income per level, no limit | 4, 6, 8, and 2 more each time |

The one-off levels cost 56 stars in total.

## Also in this release
Three higher ranks: $10M, $100M and $1B earned.

## Screens
- Vault: a goal card under the tap button, with progress and Claim. It disappears after goal 12.
- Stats: the Prestige card says how many stars a restart pays now, and opens the perk shop.
- Perks: stars held, then one card per perk with its level and price. Buttons are at least 44px.

## Later releases
Each gets its own rules and mockup for approval.

| Release | Contents | Size |
|---|---|---|
| B: Daily | Daily tasks and streak, daily deal, Lifestyle set bonuses, achievements | Medium |
| C: App Studio | The new business, unlocked with stars; collection book | Large |
| D: Events | Weekly events, short news events, best-run records | Medium |
| E: Expansion | More cities with their own rules, holding company, food truck, staff with traits | Large |
| Any time | Sound with a mute switch, offline play from the Home Screen, code tidying | Small to medium |

Everything runs on the phone with no server. Changing the phone clock can cheat daily and weekly rewards; for a
single-player game, remembering the latest date seen is enough. No casino, ads or purchases.

## Approaches
- Stars and a perk shop (chosen): each player picks their own order, and Brand power never runs out.
- A bigger flat bonus per Prestige: small to build, but there is nothing to choose or aim for.
- Automatic unlocks at set Prestige counts: easy to follow, but every player gets the same path.

## Builder's calls
- All prices and rewards are first guesses. None has been tested by playing through.
- The new ranks are Industry Giant, Global Magnate and Empire Legend.
- A goal that has been met stays claimable, even if a tenant leaves or a taxi is scrapped.
- Older saves have no record of past car sales, so goal 6 needs one new sale.
- Each perk card shows what the next level gives. Buying a perk does not ask for confirmation.
- Head start money is not counted as earnings.
