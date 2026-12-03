# Sunnyshore Strip

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/lz20080830-dotcom/tycoon-game/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/lz20080830-dotcom/tycoon-game/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

A boardwalk tycoon for make.fun's **best-tycoon-game-20261203-0400**.
You keep a seaside promenade: buy plots, raise stalls, set prices,
stock shelves, hire hands, and take the night's ledger seriously.

## The game

Eight plots run along the deck — the first four are yours, the rest are
for sale. Six things can be built, each with its own silhouette:
a Lemonade Stand ($40), a Burger Shack ($90), an Ice Cream Parlour
($120), a Gift Shop ($160), an Arcade Hall ($260) and a Ferris Wheel
($500, which sells nothing but draws the whole strip's crowds in).
Stalls upgrade to level 3 for more shelf room and more pull.

Visitors stroll in from both ends with a thought bubble showing what
they fancy. They queue at the best-stocked counter of that kind, pay —
a coin pops with the amount — and leave happy; a bare shelf or a long
queue sends them away, and the miss is counted. Each kind of stall has
one price setting (Budget / Fair / Premium) trading margin against
desire. Restock one counter or all of them; hire up to four hands to
speed every counter, and pay their wages at night.

The weather bends everything: ice cream flies in a heatwave, the
arcade loves rain, and a cruise day floods the gift shop. Tomorrow is
always forecast in the top strip, beside the money, the day clock and
the stock count. Every night a profit screen itemises sales,
restocking, wages, upkeep and — every seventh night, warned about the
day before — the promenade rent, plus an overdraft fee if the till
sank. Net worth (till plus everything built and bought) earns five
stars from $400 to $9,000: Strip Legend.

Days run 48 seconds, with pause and a ×3 fast-forward. Mouse to play;
Space pauses, F speeds up, Esc closes a panel.

## Layout

- `main.ts` — the hand-in program (kit skeleton): copies `game/` and
  `screenshots/` to the output and writes `dossier.json`.
- `game/index.html` — the page; everything is drawn on one canvas.
- `game/src/data.js` — every balance number: plots, stalls, prices,
  weather, night charges, star goals.
- `game/src/economy.js` — the rules and the run's state; no DOM.
- `game/src/crowd.js` — the visitors: spawning, wanting, queueing,
  being served, walking off.
- `game/src/view.js` — all drawing and the clickable zones.
- `game/src/input.js` — pointer and keyboard, mapped to the stage.
- `game/src/sound.js` — synthesized effects (coin, build, day's end);
  no audio files.
- `game/src/scenes.js` — the staged states the screenshots show.
- `game/src/rng.js` — the seeded generator every run draws from.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Serve it locally with `node serve.ts` (http://localhost:8080). No
build step, no libraries, no images, no network: the art is canvas
shapes and the music of the till is WebAudio.
