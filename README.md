# turkey-run-game-v2-makefun

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/xomgenit/turkey-run-game-v2-makefun/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/xomgenit/turkey-run-game-v2-makefun/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Gauntlet — a 5-stage turkey escape.** A top-down turkey escape game in plain canvas JavaScript, no build step and no network. You are the turkey in the week before Thanksgiving: gather corn to unlock the escape gate, outrun a farmer who patrols, chases, searches and guards the gate, shake off Biscuit the farm dog who follows your scent trail, hide in corn rows and under tables to break line of sight, dodge telegraphed falling carving knives, and keep out of the oven's glowing mouth — across five stages: the farmyard, the cornfield, the barn, the kitchen, and the feast hall. Pick an upgrade after every stage (Swift Feet, Big Lungs, Corn Magnet, Quiet Steps, Thick Feathers, Golden Beak), flutter-dash with Space, steer with WASD/arrows or the mouse, and chase a better score to unlock new tail-feather colors. Stage select with saved progress, a live minimap, and all art and sound generated in code (WebAudio gobbles included).

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Run |
| Hold mouse | Run toward the pointer |
| Space | Flutter-dash |
| Enter / click | Confirm screens, restart |
| S (on title) | Stage select |
| 1-5 / 1-3 | Pick a stage / pick an upgrade |
| P | Pause |
| M | Mute |

## Run it

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in a desktop browser
```

To hand the entry in the way the grader does: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x90fkarn&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
