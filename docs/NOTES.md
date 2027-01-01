# Project notes

Every session working on The Golden Trail reads this first and updates it before it finishes. It replaces carrying prompts from one session to another by hand.

This repository is public. Keep names, emails, account details, private file paths and prices out of this file.

## How to use it

1. Run `git fetch`, read any new commits, then read this page.
2. Find your workstream below. Touch only its files. If you need somebody else's, leave a line under **Handoff**.
3. Before you finish, update your workstream's state and add a dated line under **Handoff**. Keep it short: what changed, what is next, what to watch for.
4. Delete handoff lines once they are dealt with. Git keeps the history.

## Decisions that hold

- **Bramble and Ember keep their current designs**, and so do the other cats. Bramble is she, Ember is he.
- **The story is fixed** ([SCRIPT.md](SCRIPT.md)). Ask before changing dialogue or story beats.
- Dialogue says exactly what it means. Subtitles only, no boxes. New lines are shown and agreed before they are recorded.
- Talking scenes are seen through Bramble's eyes. Games may go out to third person, with a rich, animated display.
- Arcade games last about 75 to 90 seconds. `S` ducks.
- Sound stays quiet. No constant meowing.
- Ember moves about; he does not stare straight at the player.
- The ribbon stays whole until Bramble cuts it in Film 5.
- Never put flat, code-drawn art beside paintings.
- Anything that spends money needs an agreed plan and price first.
- Finished work goes straight to `main`, which is the live site. Experiments stay on their own branch until they are chosen.

## Workstreams

| Workstream | State | Files |
| --- | --- | --- |
| **Parent** | Holds the overall picture, starts the others, and joins their work together | `docs/NOTES.md`, `README.md` |
| **Opening film** | New middle being animated: Ember goes too fast, gets lost in cloud, spirals and lands in the light. To be shown before it goes in | `game/public/films/F1.mp4`, `fall` in `game/src/film.js` |
| **Realistic look** | Trying one section, Firefly Lane, with a realistic world and the same cat and fish. Not chosen yet; the live game stays anime | `engine/`, `game/public/engine.js`, the look switch in `game/src/main.js`, `game/src/chapters/firefly-lane*.js`, `game/src/foliage.js` |
| **Games** | All live. The newest ones still need a real person to play them | `game/src/quests/`, [GAMES.md](GAMES.md) |
| **Cats** | Complete | [FIRST-LIGHT.md](FIRST-LIGHT.md), `engine/soft.py` |

## Realistic look: what is known

- The world was realistic before the anime look (`dea5474`, then `470ac7d`). Both are still in the engine: `engine/realism.py` underneath, `engine/anime.py` on top.
- In a dev page, `game.view.u.anime.value = 0` turns the anime treatment off for the world. The cats and Ember stay as they are, because the cats are built from `Bellweather.look`, which still says `anime`. That alone makes the lane darker and calmer.
- The noisy feeling comes mostly from the anime wet ground: reflections break into hard bright and dark blotches. Strong colour everywhere and bright shadows make it worse.
- Real alleys at night in the rain: most of the picture is deep shadow, with a few warm lamps. Blacks are black. Stone paving has clear joints, and each lamp becomes one long soft streak on it. Wood is dark and matt. Only the lamps have strong colour.
- Still unrealistic with anime off: the rounded bushes, flat petals and leaves, thick glossy pots, the blue sky glow and the painted ground texture.

## Handoff

- 2027-01-01, parent: notes started. The realistic look gets its own session and branch.
- 2027-01-01, parent: film clips are rendering on the same graphics card as the game, so frame rates measured at the same time read low.
