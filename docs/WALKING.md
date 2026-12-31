# First-person walking and Ember — complete

The walk uses Bramble's First Light rig. Ember reacts during playable walks using the current story and recordings. The player keeps control of the camera and can stop to listen. No new lines or audio files are required.

## Bramble

`game/src/forepaws.js` keeps a supporting paw fixed while the other reaches, rolls off its toes and settles. It measures travel relative to the ground or moving deck. Touchdown triggers the surface sound. The camera uses that same step phase, with less motion in calm mode. Lateral speed is capped at 1.46 m/s for walking and 1.96 m/s for running. Forward speeds are unchanged.

`game/src/first.js` supplies the foreleg callback while the player has control. `engine/first.py` connects it to the original rig. `engine/soft.py` adds close-up detail to the visible front paws. The generated engine needs rebuilding after changing either Python file. The raised hatch in Sleeping Canal uses the active chapter's deck height.

## Ember

`Game.bark` passes the speaker, line and duration to `game/src/walk-flight.js`. Edit `reaction` when adding dialogue that needs a specific move. The same animation can use recorded speech timing or the existing subtitle timing. A short line gets a smaller gesture. The companion can also lead toward nearby sights between exchanges. The ribbon limits travel without steering the player. Scripted shots, busy tasks, hiding, sickness and being carried retain their own staging.

## Checks

Run `npm run build` and `node --test tools/cat/forepaws.test.mjs tools/cat/walk-flight.test.mjs` from the repo root. With `npm run dev`, open these local checkpoints.

- [Lantern Market](http://127.0.0.1:5210/?dev&at=4) — look down and walk, back up, sidestep, crouch, stop, jump and reach.
- [Sleeping Canal](http://127.0.0.1:5210/?dev&at=7) — stand still while the deck moves, then take a step on the raised hatch.
- [Mountain Bathhouse](http://127.0.0.1:5210/?dev&at=12) — walk towards the bathhouse and watch the ribbon stretch. Ember comes back to ask about the water.
- [Whispering Woods](http://127.0.0.1:5210/?dev&at=10) — after the conversation, walk until Ember counts Bramble's feet and traces a figure eight.
- [Firefly Lane](http://127.0.0.1:5210/?dev&at=1) — follow the gold to see the rising spiral.
