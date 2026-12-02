[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/0xzunid/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/0xzunid/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
<sub>Entered on [make.fun](https://make.fun/?ref=1q7g6m7h&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

# 🌱 Verdant Vale — A Gardening Game

A complete, original gardening game that plays offline in a desktop browser
from its own files. Made for the make.fun bounty
`best-gardening-game-20261201-2200` ("Make the best gardening game") —
[bounty page](https://make.fun/bounty/best-gardening-game-20261201-2200).

## The game

You inherit a patch of lawn in Verdant Vale and one year — 28 days, Spring
to Winter — to make the most of it.

- **Plant** — four crops on four different schedules: 🥬 Vale Lettuce (2
  days), 🥕 Ember Carrot (3 days), 🍅 Sun Tomato (4 days), 🎃 Moon Pumpkin
  (6 days). Pick a seed in the shop (keys **1–4**, click a row to buy more),
  then click an empty plot — or stand by it and press **E**.
- **Water** — crops only grow overnight if their plot is watered. Hold the
  watering can (**Q** swaps to your hand) and click a plot, or press **E**
  beside it. Water drains faster in Summer; Winter growth is halved.
- **Harvest** — ripe crops sparkle ✦. Click or press **E** to harvest and
  sell at once; coins go straight into your purse.
- **Seasons** — the calendar at the top shows the season and the day. Each
  season pays **1.5×** for one crop: plant what the season rewards.
- **End the day** — press **N** (or the End Day button) to sleep: crops
  grow, water drains, and a new day begins. Golden beetles sometimes
  wander in — click one for **+5 🪙**.
- **The year ends** after Day 28 with a grade (S/A/B/C/D) for the coins you
  earned. Broke with no seeds and no crops? The community grants you
  5 coins and 2 lettuce seeds — a garden never truly dies.

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrows | Move the gardener |
| Mouse click | Use the tool on a plot · buy/select seeds · catch beetles |
| E | Use the tool on the nearest plot |
| 1–4 | Pick a seed (lettuce / carrot / tomato / pumpkin) |
| Q | Swap tool (watering can ↔ hand) |
| N | End the day |
| P | Pause · H — help · M — mute · Enter — start · R — restart after the year |

## Play it

```sh
node serve.ts
# open http://localhost:8080/game/index.html
```

No network, no accounts, no build step — plain static files and a canvas.
All art is drawn in code and all sounds are synthesised with WebAudio.

## Files

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` + `game/src/*.js` — the game itself (ES modules):
  `config.js` (crops, seasons, tuning), `world.js` (garden, days, economy),
  `player.js` (gardener + tools), `render.js` (all drawing + HUD),
  `audio.js` (synthesised sounds), `shots.js` (screenshot scenes),
  `main.js` (loop + input).
- `screenshots/` — four real renders of the game's own code.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.

## License

MIT. See `LICENSE`.
