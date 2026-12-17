# Aventus — "Smell Like Luxury"

A 12 s vertical (1080×1920, 30 fps) perfume spot with a soundtrack: **out/aventus-smell-like-luxury.mp4**

| Time | Beat |
|---|---|
| 0.0 – 1.1 s | A field of gold nodes (a connected network) drifts in. "SMELL LIKE / LUXURY" fades in at the back. |
| 1.1 – 4.4 s | The nodes swirl and come together as a glowing wireframe of the bottle, from the bottom up. |
| 4.3 – 6.0 s | A scan line turns the wireframe into real glass, from the bottom to the top. A light sweep follows. |
| 6.35 – 7.15 s | The camera pushes in and the cap lifts off. |
| 7.2 s | First spray: a mist cloud and fine droplets burst toward the camera. "LUXURY" starts to fill with gold. |
| 9.0 s | Last sprinkles: the second spray sends droplets right into the lens as bokeh. "LUXURY" lights up in full gold with a shimmer. |
| 9.9 – 12 s | Hold on the bottle with a light sweep, then fade out. |

## Files
- `index.html`: the whole animation, drawn on a canvas. Open it in a browser to watch a live preview that loops.
- `render.js`: renders each frame in headless Chromium, builds the sound design with ffmpeg, and encodes the MP4.
- `fonts/`: Cinzel and Cormorant Garamond (SIL Open Font License).

## Re-render
```bash
node render.js                      # full video  -> out/aventus-smell-like-luxury.mp4
node render.js --stills 3.8,7.5,9.6 # quick PNG stills at the given seconds -> out/stills/
```
Needs Node, Playwright with Chromium, and ffmpeg. Change the timing in the `T` object at the top of `index.html`. Change the text in `drawText()`.

---

# Higgsfield AI version: 1080×1080

**higgsfield/aventus-smell-like-luxury-1080x1080.mp4**: 11 s, 1:1, with sound. Made with Higgsfield AI: the image model Nano Banana 3 for the keyframe and Seedance 2.5 for the video.

The background is black velvet with an art-deco gold frame and a marble plinth. **SMELL LIKE LUXURY** is in highlighted gold behind the bottle.

| Time | Beat |
|---|---|
| 0 – 2 s | Gold light nodes drift in the dark. |
| 2 – 3.5 s | The nodes come together as a glowing gold wireframe of the bottle, which turns into real glass. |
| 3.5 – 5 s | "SMELL LIKE LUXURY" fades in behind the bottle. |
| 5 – 7 s | The cap lifts off and the atomiser is pressed. |
| 7 – 8.5 s | The spray mist bursts toward the camera. "LUXURY" lights up with a gold highlight. |
| 8.5 – 11 s | The last sprinkles fly into the lens as golden bokeh, then the image clears to the bottle. |

How it was built: `keyframe.png` (the approved hero frame) is the last frame of `clip1-1080p.mp4` and the first frame of `clip2-1080p.mp4`, so the two clips join without a visible cut. `assemble.sh` scales both clips to 1080×1080, joins them, and adds sound design synthesised with ffmpeg.
