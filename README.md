# Sunnyshore Strip — a boardwalk tycoon

An original tycoon game that plays offline in a desktop browser from the
static files in `game/`. You run a seaside boardwalk: buy plots, raise
stalls, keep the shelves stocked and the crowds fed, and mind the rent.

## The game

- **Eight plots** along the boardwalk, four open at the start and four
  roped off for sale. Six building types with their own silhouettes and
  economics: Lemonade Stand, Burger Shack, Ice Cream Parlour, Gift Shop,
  Arcade Hall, and a Ferris Wheel that draws crowds to every neighbour.
- **Customers with minds of their own** stroll in from both ends, want one
  kind of stall (watch the thought bubbles), queue at the best-stocked
  one, pay — a coin pops — and stroll out. Visitors who want something
  nobody sells leave unhappy, and that lost demand is visible.
- **Prices, upgrades, staff.** Set a Budget / Fair / Premium price level
  per building type, upgrade stalls to level 3 for more appeal and shelf
  room, restock by hand or all at once, and hire up to four hands who make
  every counter faster — for a daily wage.
- **Weather and the calendar.** Sunny, Bright, Cloudy, Rainy, Heatwave and
  Cruise Day each bend demand differently (ice cream flies in a heatwave
  and melts in the rain; the arcade loves rain), and tomorrow's weather is
  always forecast in the top strip.
- **The books close every night.** A profit screen itemises sales,
  restocking, wages, upkeep and — every seventh day — boardwalk rent,
  with an overdraft fee if you let the till sink. Grow your net worth
  through five star thresholds to become a Strip Legend.

One strip of the screen always holds money, the day and its progress,
total stock, your stars and the weather. Days run 48 seconds, with pause
and a ×3 fast-forward; Space pauses, F speeds time, M mutes, Esc closes a
panel. Sounds are synthesized with WebAudio — there are no audio files.

## Layout of the source

`game/index.html` loads `game/src/main.js`; every file has one job:

- `config.js` — all balance data: buildings, prices, weather, wages, rent
- `random.js` — a seeded RNG, so one seed replays one strip
- `economy.js` — the rules: building, upgrading, restocking, pricing,
  hiring and the end-of-day settlement (no DOM, unit-tested from Node)
- `crowd.js` — the customers: spawning, wanting, queueing, paying
- `render.js` — all drawing, and the click zones the input tests
- `input.js` — mouse and keyboard
- `audio.js` — synthesized sound effects
- `shots.js` — the deterministic scenes the screenshots were taken from
- `main.js` — the day clock and the screen flow

## Handing it in

`main.ts` at the root (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored library in `vendor/makefun-game.ts`, exactly as the kit's starter
does. Serve the game locally with `node serve.ts`.
