# Gameplay previews

Four playable experiments use Bramble’s existing rig, the current chapters and the same WebGL renderer as the story. Open any link and choose **Play**. The other previews are linked on its title screen. The open book has a **Back to previews** button. The ordinary [story](https://ryanbow230.com/bellweather/play/) keeps its existing route and checkpoints.

| Play | What to try |
| --- | --- |
| [Pounce](https://ryanbow230.com/bellweather/play/?try=pounce) | Hold W to reach the first light. The camera moves alongside Bramble to show the crouch, reach and landing. Press Space as the hand enters the mint arc to leap for each remaining light. Each arc has different timing. A miss is a short hop with a retry on the same light. Keep walking to reach the gate. |
| [Rain Gate](https://ryanbow230.com/bellweather/play/?try=gate) | Choose any clue with keys 1–3 or the markers. Bramble points and calls Ember to bring back the high tags. Time a dig with Space for the buried one. Match the symbols on the door to the lock and enter the three digits. A wrong answer keeps all the clues. Next, match the dials to the arrows on the tags. A press on 1, 2 or 3 rotates that dial clockwise and its neighbour counterclockwise, wrapping around from the third to the first. E or **Ask Ember** highlights a useful next move. |
| [Market Run](https://ryanbow230.com/bellweather/play/?try=chase) | Follow Ember up the three lanes. A/D or left/right changes lanes. Space or up jumps onto turquoise carts, across gaps and over fruit baskets. S or down slides under banners. Avoid the red carts marked with an X. One collision brings the alley cats close for 6.5 seconds. A second collision during that time sends you back to the last checkpoint. Reach the paper fish stall to start the search for Ember. |
| [Fish Bells](https://ryanbow230.com/bellweather/play/?try=bells) | Press F at the paper fish. Watch and listen for the three bells. Repeat the order with keys 1–3 or tap the fish. R replays the call. A mistake keeps the right taps and gives a visual hint. The barrel is next. |

Touch controls appear in the scene. Hold the street to walk. Tap the timing wheel to pounce or dig. Tap the tags and the dials to work the gate. Swipe across the street to change lanes, up to jump or down to slide. A tap during the run also jumps. The **Still camera** setting slows the wheel and keeps the gentler chase pace.

## Story placement

The two pairs can be tested in sequence. Pounce leads to Rain Gate, and Market Run leads to Fish Bells. Market Run takes the place of the opening stroll and alley confrontation **in that preview only**.

The run begins on a 216-metre approach to the paper fish stall. The 23 rows of obstacles are divided into thirds with checkpoints at 72 and 144 metres. Bramble accelerates from about 5 m/s to 10.5 m/s at the last basket, then slows to land by the stall. Ember starts signalling turns earlier as the pace rises. Retries return to the pace of the last checkpoint. The original market still hosts the crowd scene and the search.

### Cart route

Follow the mint rails for the elevated path. A missed lip counts as a hit and Bramble scrambles up. Run off the end or change to a lower lane to drop back down. A street-level line remains open through the whole course.

| Distance | What to try |
| --- | --- |
| 23–46 m | Take the left cart, then jump the gap onto the next one. The right lane stays at street level. |
| 81–101 m | Jump onto the middle cart and spring up to the second tier. Clear the fruit basket on top. The street route stays left. |
| 114–125 m | Take the right cart over the banner section or slide underneath in the other lanes. |
| 153–187 m | Jump onto the right cart. When the middle cart draws level, switch across without jumping. Jump the gap and run down to the last set of obstacles. |

### Rain Gate

The gate stays in a single courtyard. The two high tags and the buried tag each carry a symbol, number and arrow. The arrows appear when the number lock releases. The dials follow the lock’s symbol order. A correctly aligned dial glows mint. The hint recalculates after every turn so the player can experiment without losing clues.

## Implementation

- `game/src/main.js` chooses a starting checkpoint from the four recognised `try` values. Preview sessions read preferences and suppress writes to the normal story save. No separate art export, debug flag or save migration is required.
- `game/src/quests/play.js` switches the camera, shows the whole cat, takes input and releases control on exit. Each activity returns to the surrounding chapter. `timing.js` uses simulation time for both the indicator and the success test.
- `pounce.js`, `gate.js`, `chase.js` and `bells.js` hold the playable sequences. `market-run.js` defines the cart spans and heights for the geometry, landing checks and Ember’s flight. `run-street.js` builds the road and recycles the stalls. `market-trim.js` adds planks, brass fittings, timber grain and a wave print to the props along the chase. The chase raises the first five overhead lantern strings for camera clearance. The bells use the existing chime sounds and the gate reuses Bramble’s spoken “Ember?”.
- Run `node --test tools/cat/*.test.mjs` and `npm run build` from the repository root. Test missed timing, the wrong lock order, hints after extra turns, capture after each checkpoint, a repeated bell pattern and the transition back to first person. Open the unmodified story URL to check that its saved position is unchanged.

## Firefly Lane

The first flight beyond the gate also uses the new framing in the ordinary story. Bramble follows Ember up and then looks down as she returns. Her reflection comes from the same wet paving that reflects the shops. Check both “My fin’s gone wrong” and “It’s quite dark” at the end of Chapter One.
