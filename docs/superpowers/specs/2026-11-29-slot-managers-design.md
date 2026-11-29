# Car condition and garage slot managers

Approved by the owner on 2026-11-29 ("Yes, build it"), after a mockup.

## Why

Selling cars takes several taps each. The owner wants a manager who does the same steps and hands over the profit after a cut, and cars that differ by condition.

## Car condition and odometer

Every new car has a condition and an odometer reading. The class price range is multiplied by the condition.

| Condition | Odometer (km) | Price and sale | Hidden fault chance | How often |
|---|---|---|---|---|
| Poor | 150,000 to 300,000 | x0.6 | class chance x2 | 25% |
| Fair | 60,000 to 150,000 | x0.85 | class chance x1.3 | 35% |
| Good | 15,000 to 60,000 | x1.1 | class chance x0.7 | 30% |
| Like new | 500 to 15,000 | x1.5 | none | 10% |

- Class chances stay 15% (common), 25% (rare), 35% (classic). Repairs stay 20% of the car's value.
- A Like new car needs no inspection and says so.
- Cars and listings from before this change keep their price and show no condition.
- Photos are the same for every condition.
- Builder's call: the daily deal car is Good or Like new, since it is sold as having no fault.

## Garage slot managers

- Each garage slot has its own manager: $5,000 once, keeping 25% of the profit.
- Hiring needs the dealer license. Prestige loses every manager.
- A car stays in its slot until it is sold.
- A manager buys a car with the player's money for their empty slot, never spending more than half the balance on it. If the car found costs more, they look again in 30 seconds.
- They restore it (30 seconds, plus 15 for a repair they pay), then sell it as soon as that makes a profit. While it would not, they wait.
- On a sale the player gets back what was paid, plus the profit less the cut.
- Each manager has an On/Off switch (off stops all their buying and selling) and class switches. Common and Rare start on, Classic off.
- A manager takes no cut and does nothing with a car the player bought.
- A manager's own sales do not count as car sales for goals, daily tasks or achievements. The player's share counts as earnings, so money-based ones include it.
- Managers work only while the game is open.

Builder's calls:

- Buying at the auction fills a slot without a working manager first.
- A car a manager is handling does not raise the Vault alert dot.
- The player may sell a manager's car by hand, even with the manager off; the cut is still paid, so switching off is no way round it.

## Approaches

1. One manager type per slot (chosen): easy to follow, grows with the garage.
2. One manager for the whole garage: the first draft; the owner chose per slot.
3. Trainee and pro levels: more to balance; can be added later.
