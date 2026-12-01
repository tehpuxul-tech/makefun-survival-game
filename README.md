# Pulau Bertahan — Make the best survival game

**Pulau Bertahan** ("Surviving Island") is an original island-survival game
built for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200)
($100, 50 places). Vanilla JavaScript + canvas, no libraries, no network —
it plays offline in a desktop browser from its own files.

## The game

You wash up on a small island with nothing but your hands. Gather wood from
trees, stone from rocks and berries from bushes. Eat berries to stay fed,
build a campfire to keep the wild boars away at night, and raise a shelter
to rest and heal. Each night more boars come; from the second night, storms
may roll in. How many days can you survive?

- **Day/night cycle** — 60-second days, 30-second nights, with a sun/moon
  dial in the HUD. Boars spawn at dusk; storms can strike from day 2.
- **Health + hunger** — hunger drains over time; starving drains health.
  Berries restore hunger, shelter restores health.
- **Gather & build** — click a tree, rock or bush to gather it; press `1`
  for a campfire (5 wood + 3 stone) and `2` for a shelter (8 wood + 4 stone).
- **Threat** — wild boars chase you at night. Click one in range to drive
  it off; a lit campfire keeps them at bay.
- **Score** — gathering, building, driving off boars and surviving whole
  days all add points. The best score is kept in this browser.

## Controls

- **WASD / arrow keys** — walk
- **Mouse click** — walk to a spot, gather a resource, or hit a boar
- **1** — build campfire, **2** — build shelter, **E** — eat a berry
- **Space** — start / restart, **P** — pause

## Play it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game as static files (`index.html` + `src/*.js`).
- `screenshots/` — four real renders of the game's own code (1280×720).

## License

MIT — see `LICENSE`.
