# The Last Wind Bell

A story preview built from the published Lantern Rain distribution. From the repository root, run `python wind-bell/build.py` and open `wind-bell/preview.html` in a WebGL 2 browser. No server, packages or network needed. The generated game stays out of Git. The original game remains at `play/index.html`.

## Creative brief

Bramble finds a baby skyfish in a fallen lantern. The festival wind has failed, leaving Pip stranded below the clouds. Bellweather is a linear walking visual novel. Each chapter has one path. Hold W or push the stick forward to advance. S retraces the current stretch. The camera can look around independently. Corners turn automatically, and the player cannot stray sideways, miss a scene or walk past a chapter boundary. Let the player stroll, look around and pause anywhere between scenes. Pip waits for Bramble. Each new vista reveals a piece of the migration story through movement, light or a character’s gesture. Give every chapter a continuous walking route. Jumps lead to optional views. Keep puzzles, collectibles, timers and precision platforming off the main path.

Walk forward from the opening. The rescue, chimes and canal encounter begin on approach. At the drinks machine, the camera turns towards the canal. Drift with the lights or stop to watch them. Advance the scenes at your own pace. The bridge is the end of this preview. At the end, watch the canal or replay from the beginning. There is no free roaming or fast travel.

## World layout

The [illustrated chart](route.svg) shows story connections. It is a schematic, not a survey. Keep the existing harbour coordinates. Extend the north side past Bamboo Walk and Hill Shrine. Reserve the skyline above the shrine for the summit so players can see the destination from the harbour. Give each district a sightline back to an earlier landmark and one clear transition to the next scene.

| District | Play and reveal | Lasting change |
|---|---|---|
| Firefly Lane | Approach Pip’s lantern. Walk together under the chimes and watch the skyfish cross the canal. | Rain lets up and fireflies take flight. |
| Lantern Market | Follow the westbound street from the lane via Clocktower Canal to Market Square. Solaire leads the pair under a canopy of banners. A breeze lifts one. Its pattern shows the old waterway. | First bell lights the stalls. |
| Sleeping Canal | Return along the water by boat. Watch the boat wake turn the wheel. A mural shows the migration. | Second bell restores the current and opens a boat shortcut to Tide Gate. |
| Whispering Woods | Beyond Bamboo Walk, follow rustling branches, with moving leaves as a visual cue. Stone cats face the mountain spring. | Wind lifts a fallen canopy to reveal the baths. |
| Mountain Bathhouse | Walk past the pools as steam parts to reveal a mural. An elder remembers the last time the summit froze. | Third bell clears the mountain pass. |
| Silent Peaks | Follow tracks through snow as Pip melts the frost along the path. | Updrafts return above Hill Shrine. |
| Shrine Above the Clouds | Ride an updraft together as the last bell answers Pip. | The skyfish return. Ride home above the route. |
| Lantern Festival | Rejoin Stanley in the harbour. Friends met along the way recognise Pip. | End on the same view that opened the story, then offer a replay. |

## Build order

1. **This preview** uses the existing lane. Spawn at (56.5, 21.6), rescue at (55.8, 18), chimes across the lane at z = 11.5. Keep the central path open. Turn west at (56.5, 8.43). The farewell shot starts near (52.5, 8.43). Test the entire route using forward movement and dialogue controls alone.
2. **Market**. Playtest the westward walk, add a handoff from Pip to Solaire and prototype climbable stalls over Market Square. Replace legacy trail dialogue and fish rewards with festival guests. Let Odin offer a boat ride. Meet Stanley on the main path.
3. **Canal**. Prototype moving platform contact, camera clearance under Vermilion Bridge and a safe bank reset. Make the first two bells visible from Teahouse Rise. Check that holding forward reaches the next chapter without steering.
4. **Mountain**. Block out woods, baths and peaks before detailing them. Check sightlines, collision, performance and weather transitions on touch and desktop. Add Pip reactions, accessible sound cues and rest spots.
5. **Homecoming**. Fly over the restored districts, land among the residents and walk the final stretch home. Check that the whole journey works without detours or optional tasks.

## Integration

The public repository contains a compiled game. The builder checks each integration point and fails on an unfamiliar bundle. Move the story hooks into the original source modules when available. Preview state is isolated from all harbour saves. The playable route runs from Firefly Lane to the canal overlook. The wider harbour is scenery. Resident dialogue support is retained for future chapters, outside this walk. The illustrated route is a planning view, not fast travel.

## Camera and friendship storyboard

Keep Bramble in frame from the first shot. Movement pauses during story scenes. Advance with Continue, E, Space or the right arrow. Back or the left arrow revisits a line. Reduced motion removes camera drift while retaining every line. Use V for optional cat-height exploration. Press M to see the story route or replay the prologue.

| Moment | Direction | Story purpose |
|---|---|---|
| First light · implemented | A third-person descent behind Bramble on the rainy lane. Keep the lantern visible through the handoff. | A tiny stranger needs help. |
| A thank-you circle · implemented | Walk up to the lantern. Hold a wide shot as Pip swims one loop around Bramble with a trail of gold sparks. Move closer as he dips in thanks and hovers a little way ahead. Reduced motion opens on the resting pose. | A rescue becomes a friendship. |
| Two lights · implemented | After the three chimes, hold a hand-drawn story card until the player chooses to help Pip. Two adult skyfish appear above the ridge. | Pip recognises his parents. Bramble offers a paw. |
| The way back · planned | Solaire lends a strip of festival ribbon. Odin knots it to the boat. Each friend leaves a matching ribbon along the return route. | Friends keep a way home open for both travellers. |
| Above the clouds · planned | A pre-rendered wide shot can show the full migration. Stay behind Bramble’s shoulder as Pip swims away, hesitates and returns to repeat his thank-you circle. | Echo the first meeting before the ride home. |
| Home · planned | Match the first frame on Firefly Lane. The lantern now holds a little nest. Pip curls into it and Bramble settles alongside. | Pip can visit both homes. |

For optional pre-rendered shots, use the same character models and framing as gameplay. Match weather and wardrobe or cut to a distant silhouette. Provide captions, a skip control, and an illustrated fallback so a missing video never blocks play.


## Conversation rules

Keep narration, clues and requests in dedicated scenes. Let the player linger on each shot and read at their own pace. Only objectives and interaction prompts belong in the walking view. Pause Bramble’s movement and release held inputs. Do not switch back to exploration between a line and its illustration.

Future resident scenes should begin automatically on the route. Frame both cats or cut to a close-up at short distances. Let each act of kindness happen within the scene without opening a quest menu. The prologue uses subtitles and character sounds without spoken voice-over.

Checkpoints advance after the last line. Reloading during the rescue or family reveal restores the preceding playable stage. Walking back to the landmark replays the scene.

## Pip dialogue

The preview has subtitles for four lines. No voice recordings are bundled yet. The builder embeds any matching WAV files in `wind-bell/voice/`. Playback follows the sound setting and stops on a page change.

| File | Line |
|---|---|
| hello.wav | Oh! You heard me. I’m Pip. What’s your name? |
| walk.wav | I lost my family in the rain. Will you walk with me? |
| listen.wav | Bramble, listen! That’s my mum! She’s calling me! |
| promise.wav | Don’t worry, Bramble. I’ll wait for you. I promise. |
