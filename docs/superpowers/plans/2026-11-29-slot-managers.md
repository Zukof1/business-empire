# Slot Managers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Cars have a condition and odometer, and each garage slot can hire a manager.

**Architecture:** Rules go in `logic.js`, drawing in `ui.js`. Cars gain `slot`; managers are saved in `state.slotManagers`.

**Tech Stack:** Plain scripts, `node --test tests/*.test.js`.

**Spec:** `docs/superpowers/specs/2026-11-29-slot-managers-design.md`

## Global Constraints

- Phone sizes: buttons at least 44px, nothing scrolls sideways (`tests/layout-check.js`).
- Old saves load and keep their prices.
- Commit and push only when the owner asks.

## Review Focus

1. A save with cars but no slots: each gets its own slot, none is lost.
2. A manager with too little money: no spending past half, no new car rolled every frame.
3. Demand low: no sale at a loss.
4. Repair the player cannot afford: the car waits, money never goes below zero.
5. The screen redraws while a manager works: buttons point at the right car.

---

### Task 1: Condition and odometer

**Files:** `logic.js`, `daily.js`; test `tests/car-condition.test.js`.

**Produces:** `CAR_CONDITIONS`, `logic.pickCondition(roll)`, `logic.getCondition(car)`, `logic.rollCar(tier)` returning a listing with `condition`, `km`. `makeDealerCar` keeps both.

- [x] Failing tests: odds 25/35/30/10; km inside its band; value inside class range times worth; fault chance per condition; Like new never faulty and not charged for inspection; deal car is good or new; old cars unchanged.
- [x] Implement; update the old price-range test.

### Task 2: Slots and managers

**Files:** `logic.js`, `daily.js`; test `tests/slot-managers.test.js`.

**Produces:** `assignSlots()`, `getCarInSlot(slot)`, `getFreeSlot()`, `getSlotManager(slot)`, `getSlotManagerCost()`, `hireSlotManager(slot)`, `toggleSlotManager(slot)`, `toggleManagerClass(slot, tierId)`, `isManagedCar(car)`, `processDealer(now)`; saved `slotManagers[slot] = { on, buys, last, earned, nextLookAt }`; car fields `slot`, `byManager`.

- [x] Failing tests for every rule in the spec's manager list and Review Focus 1 to 4.
- [x] Implement; the game loop calls `processDealer`; Prestige clears `slotManagers`.

### Task 3: Screens

**Files:** `ui.js`, `styles.css`, `index.html` (`?v=30`); test `tests/slot-manager-screens.test.js`.

- [x] Failing tests: condition and odometer on auction and garage cards; slot headings; hire offer, controls, last sale and cut; empty slot explains what the manager is waiting for; buttons use the car's list index; managed cars raise no alert.
- [x] Implement; add the dealership with managers to `tests/layout-check.js`.

### Task 4: Verify

- [x] All tests; browser check at 320x568, 360x640, 375x812, 812x375, 1280x800; a played cycle; HANDOFF.md.
