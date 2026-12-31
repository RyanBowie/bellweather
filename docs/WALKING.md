# First-person walking and Ember — complete

The walk uses Bramble's First Light rig. Ember reacts during playable walks using the current story and recordings. The player keeps control of the camera and can stop to listen. No new lines or audio files are required.

## Bramble

`game/src/forepaws.js` keeps a supporting paw fixed while the other reaches, rolls off its toes and settles. It measures travel relative to the ground or moving deck. Touchdown triggers the surface sound. The camera uses that same step phase, with less motion in calm mode. Lateral speed is capped at 1.46 m/s for walking and 1.96 m/s for running. Forward speeds are unchanged.

`game/src/first.js` supplies the foreleg callback while the player has control. `engine/first.py` connects it to the original rig. `engine/soft.py` adds close-up detail to the visible front paws. The generated engine needs rebuilding after changing either Python file. The raised hatch in Sleeping Canal uses the active chapter's deck height.

## Ember

`Game.bark` passes the speaker, line and duration to `game/src/walk-flight.js`. Edit `reaction` when adding dialogue that needs a specific move. The same animation can use recorded speech timing or the existing subtitle timing. A short line gets a smaller gesture. The companion can also lead toward nearby sights between exchanges. The ribbon limits travel without steering the player. Scripted shots, busy tasks, hiding, sickness and being carried retain their own staging.

## Firefly Lane — complete

The opening now goes from the fall film to Bramble tapping the lantern. Ember comes out automatically, answers with three flashes, then speaks. The older recordings are still available in the repo. No blink, meow or interaction prompt is required.

In first person, forward follows the lane even while looking around. Hold W, up or the screen. A and D sidestep. Only the next light is active. Crossing its position collects it even during a jump or at the side of the road. The boxes, bucket and barrel are scenery. The gate scene starts on arrival, independently of voice timing. After the conversation, forward follows the bend to the bridge. Later chapters keep their free movement. Ground flecks are smaller and sparser throughout the game.

## Loading and reflections — complete

The title and chapter cards show progress, elapsed time and an approximate time left. The opening download counts actual engine and cat bytes against the sizes recorded by Vite. The rest of the bar advances as textures arrive and the scene is built and drawn. The time estimate uses transfer speed and the previous local setup duration when available. A failed load offers a retry.

Ember's body and translucent fins now render in the street reflection pass. The animated model supplies the reflected pose. Still puddles show more detail and rain adds ripples. The soft light under Ember is reduced on wet paving. In Firefly Lane, the outward swoops bring the reflection into view from Bramble's height.

## Bramble’s voice and Lantern Market

Implemented for the first-person story. The lantern opens automatically. Bramble repeats Ember’s name in the introduction. Press E or Y between lines to call Ember on a walk, or tap **Call Ember** on a touchscreen. The game reuses Bramble’s recorded “Ember?” (`play/voices/snow-23.mp3`) in the introduction and on demand. The original snow scene still uses the same recording. No new voice files are needed.

- At [the market entrance](http://127.0.0.1:5210/?dev&at=3), try the hat seller, soup and lanterns, or walk straight past all three. F, the on-screen prompt or gamepad A starts each visit.
- At [the crowd checkpoint](http://127.0.0.1:5210/?dev&at=4), the objective, marker and tapping all point to the same clue. Calling brings a fresh three-tap reply. Rustle the paper fish, lift the barrel lid, then part the ribbons. Walking forward stops beside each clue. Time alone never solves one. Reloading the checkpoint restarts the three clues.
- At Solaire’s stall, look along the row, use A/D or the arrow keys, or tap a colour. Try another ribbon before pulling gold. [After the ribbon](http://127.0.0.1:5210/?dev&at=5) the path continues to Stanley.
- `quests/market-scenes.js` owns the props and visits. `quests/taps.js` controls clue order, `quests/market-ui.js` manages prompts and `quests/ribbons.js` handles the choice. The optional third-person preview keeps its shorter walk and call sequence.

## Checks

Run `npm run build` and `node --test tools/cat/*.test.mjs` from the repo root. With `npm run dev`, open these local checkpoints.

- [Lantern Market](http://127.0.0.1:5210/?dev&at=4) — look down and walk, back up, sidestep, crouch, stop, jump and reach.
- [Sleeping Canal](http://127.0.0.1:5210/?dev&at=7) — stand still while the deck moves, then take a step on the raised hatch.
- [Mountain Bathhouse](http://127.0.0.1:5210/?dev&at=12) — walk towards the bathhouse and watch the ribbon stretch. Ember comes back to ask about the water.
- [Whispering Woods](http://127.0.0.1:5210/?dev&at=10) — after the conversation, walk until Ember counts Bramble's feet and traces a figure eight.
- [Firefly Lane](http://127.0.0.1:5210/?dev&at=1) — hold forward through four floating stars, the gate conversation and the bend. Check the opening at `?dev&at=0` and resume after the gate at `?dev&at=2`.
