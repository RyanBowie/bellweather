# The Last Wind Bell

A story preview built from the published Lantern Rain distribution. From the repository root, run `python wind-bell/build.py` and open `wind-bell/preview.html` in a WebGL 2 browser. No server, packages or network needed. The generated game stays out of Git. The original game remains at `play/index.html`.

## Creative brief

Bramble finds a baby skyfish in a fallen lantern. The festival wind has failed, leaving Pip stranded below the clouds. Each district reveals a piece of the migration route through something only a cat can do. Keep the player in control for discoveries. No combat, countdown or required pickups.

## World layout

The [illustrated chart](route.svg) shows story connections. It is a schematic, not a survey. Keep the existing harbour coordinates. Extend the north side past Bamboo Walk and Hill Shrine. Reserve the skyline above the shrine for the summit so players can see the destination from the harbour. Give each new district a return shortcut and a sightline back to an earlier landmark.

| District | Play and reveal | Lasting change |
|---|---|---|
| Firefly Lane | Free Pip, read the height of three chimes and play his call. He recognises the festival signal. | Rain lets up and fireflies take flight. |
| Lantern Market | Follow the westbound street from the lane via Clocktower Canal to Market Square. Climb stall awnings to untangle a banner for Solaire. Its pattern shows the old waterway. | First bell lights the stalls. |
| Sleeping Canal | Return along the water by boat. Knock loose a counterweight and redirect the wheel. A mural shows the migration. | Second bell restores the current and opens a boat shortcut to Tide Gate. |
| Whispering Woods | Beyond Bamboo Walk, follow rustling branches, with moving leaves as a visual cue. Stone cats face the mountain spring. | Wind lifts a fallen canopy to reveal the baths. |
| Mountain Bathhouse | Sneak through rafters and vent steam to reveal a mural. An elder remembers the last time the summit froze. | Third bell clears the mountain pass. |
| Silent Peaks | Follow tracks in snow and warm the frozen wind channels with Pip. | Updrafts return above Hill Shrine. |
| Shrine Above the Clouds | Glide through the updrafts and answer the opening call on the final bell. | The skyfish return. Ride home above the route. |
| Lantern Festival | Rejoin Stanley in the harbour. Friends helped along the way contribute personal moments. | Free exploration with chapter shortcuts and weather controls. |

## Build order

1. **This preview** uses the existing lane. Spawn at (56.5, 21.6), rescue at (55.8, 18), chimes across the lane at z = 11.5. Keep the central path open. Test approach, wrong notes, completion, reload and map navigation. The three practice chimes teach the call without spending one of the four story bells.
2. **Market**. Playtest the westward walk, add a handoff from Pip to Solaire and prototype climbable stalls over Market Square. Replace legacy trail dialogue and fish rewards with festival guests. Give Odin a boat puzzle. Let Stanley offer hints on demand.
3. **Canal**. Prototype moving platform contact, camera clearance under Vermilion Bridge and a safe bank reset. Make the first two bells visible from Teahouse Rise. Test that a player can return without repeating puzzles.
4. **Mountain**. Block out woods, baths and peaks before detailing them. Check sightlines, collision, performance and weather transitions on touch and desktop. Add Pip reactions, accessible sound cues and rest spots.
5. **Homecoming**. Fly over the restored districts, land among the residents and preserve free roam. Test with zero and all optional favours.

## Integration

The public repository contains a compiled game. The builder checks each integration point and fails on an unfamiliar bundle. Move the story hooks into the original source modules when available. Preview state is isolated from all harbour saves. Only the prologue has story logic here. Outside the lane the harbour is inherited scenery with original residents and some legacy interactions. The illustrated route is a planning view, not fast travel.

## Camera and friendship storyboard

Keep Bramble in frame from the first shot. Movement pauses during story scenes. Advance with Continue, E, Space or the right arrow. Back or the left arrow revisits a line. Reduced motion removes camera drift while retaining every line. Use V for optional cat-height exploration. Press M to see the story route or replay the prologue.

| Moment | Direction | Story purpose |
|---|---|---|
| First light · implemented | A third-person descent behind Bramble on the rainy lane. Keep the lantern visible through the handoff. | A tiny stranger needs help. |
| Nose to nose · implemented | Open the cage with E. Move to the side for a brief two-shot. Pip swims towards Bramble’s whiskers and settles at his shoulder. | A rescue becomes a friendship. |
| Two lights · implemented | After the three chimes, hold a hand-drawn story card until the player chooses to help Pip. Two adult skyfish appear above the ridge. | Pip recognises his parents. Bramble offers a paw. |
| The way back · planned | Solaire lends a strip of festival ribbon. Odin knots it to the boat. Each friend leaves a matching ribbon along the return route. | Friends keep a way home open for both travellers. |
| Above the clouds · planned | A pre-rendered wide shot can show the full migration. Stay behind Bramble’s shoulder as Pip swims away, hesitates and returns to touch noses. | Echo the first meeting before the ride home. |
| Home · planned | Match the first frame on Firefly Lane. The lantern now holds a little nest. Pip curls into it and Bramble settles alongside. | Pip can visit both homes. |

For optional pre-rendered shots, use the same character models and framing as gameplay. Match weather and wardrobe or cut to a distant silhouette. Provide captions, a skip control, and an illustrated fallback so a missing video never blocks play.


## Conversation rules

Keep narration, clues and requests in dedicated scenes. Let the player linger on each shot and read at their own pace. Only objectives and interaction prompts belong in the walking view. Pause Bramble’s movement and release held inputs. Do not switch back to exploration between a line and its illustration.

The resident camera frames both cats or cuts to a close-up at short distances. Let a resident finish speaking before offering a favour. Keep the request in the same camera setup. Use **How can I help?** or Q to hear the request and **I’ll help** to accept. The prologue uses subtitles and character sounds without spoken voice-over.

Checkpoints advance after the last line. Reloading during the rescue or family reveal restores the preceding playable stage. The player can retry the interaction to see the whole scene again.
