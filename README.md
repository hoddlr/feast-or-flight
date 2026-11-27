# Feast or Flight — A Turkey's Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hoddlr/feast-or-flight/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hoddlr/feast-or-flight/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey's escape from Thanksgiving dinner. Outrun the farmer, dodge the falling
carving knives, clear the ovens, fences and hay bales, grab the corn, and reach
the kitchen door 1500 m away to earn your pardon.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

- **← → / A D** — run left and right
- **Space / ↑ / W / click** — jump
- **↓ / S** — slide under the knives
- **P** — pause · **R** — restart · **M** — mute

Three stages: Farmyard → Barn → Kitchen. Three lives. A golden feather grants
one free hit. The farmer never stops — every hit lets him surge forward, every
corn cob pushes him back.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The game is plain static files under `game/` (no build step, no network
request), all art drawn for this entry with an image engine in the recorded
build session, sounds synthesised with WebAudio.
