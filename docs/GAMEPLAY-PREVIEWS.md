# Gameplay previews

Four playable experiments use Bramble’s existing rig, the current chapters and the same WebGL renderer as the story. Open any link and choose **Play**. The other previews are linked on its title screen. The open book has a **Back to previews** button. The ordinary [story](https://ryanbow230.com/bellweather/play/) keeps its existing route and checkpoints.

| Play | What to try |
| --- | --- |
| [Pounce](https://ryanbow230.com/bellweather/play/?try=pounce) | Hold W to reach the first light. The camera moves behind Bramble. Press Space as the hand enters the mint arc to leap for each remaining light. Each arc has different timing. Misses cost the attempt. Keep walking to reach the gate. |
| [Rain Gate](https://ryanbow230.com/bellweather/play/?try=gate) | Choose any clue with keys 1–3 or the markers. Bramble points and calls Ember to bring back the high tags. Time a dig with Space for the buried one. Match the symbols on the door to the lock and enter the three digits. A wrong answer keeps all the clues. |
| [Market Run](https://ryanbow230.com/bellweather/play/?try=chase) | A/D or left/right aims the jump. Press Space to launch. The mint ring predicts where a moving cart will be when Bramble lands. The cats give chase after the first jump. A fall or capture returns you to the start or the fourth platform. The last landing leads to the crowd and the search for Ember. |
| [Fish Bells](https://ryanbow230.com/bellweather/play/?try=bells) | Press F at the paper fish. Watch and listen for the three bells. Repeat the order with keys 1–3 or tap the fish. R replays the call. A mistake keeps the right taps and gives a visual hint. The barrel is next. |

Touch controls appear in the scene. Hold the street to walk. Tap the timing wheel to jump or dig, the arrows and Jump button to cross the market, or the objects you want to investigate. The calm setting slows the wheel and gives more time in the chase.

## Story placement

The two pairs can be tested in sequence. Pounce leads to Rain Gate, and Market Run leads to Fish Bells. Market Run takes the place of the opening stroll and alley confrontation **in that preview only**. It starts on the near side of the market because all eight jumps need the length of the street. For a permanent route, keep the optional stalls and give the cats their own continuation of the alley after the confrontation.

The gate is a single courtyard puzzle. It tests signalling and fetching without sending players back down Firefly Lane. A longer version could spread its tags across adjoining rooftops. Keep the symbols visible after discovery so players can concentrate on guiding Ember.

## Implementation

- `game/src/main.js` chooses a starting checkpoint from the four recognised `try` values. Preview sessions read preferences and suppress writes to the normal story save. No separate art export, debug flag or save migration is required.
- `game/src/quests/play.js` switches the camera, shows the whole cat, takes input and releases control on exit. Each activity returns to the surrounding chapter. `timing.js` uses simulation time for both the indicator and the success test.
- `pounce.js`, `gate.js`, `chase.js` and `bells.js` hold the playable sequences. The chase raises the first five overhead lantern strings for camera clearance. The bells use the existing chime sounds and the gate reuses Bramble’s spoken “Ember?”.
- Run `node --test tools/cat/*.test.mjs` and `npm run build` from the repository root. Test missed timing, the wrong lock order, capture after the halfway point, a repeated bell pattern and the transition back to first person. Open the unmodified story URL to check that its saved position is unchanged.
