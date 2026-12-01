# Camera Keyframe Studio

Block a two-dimensional camera move across an original harbor set. The white rectangle shows the lens framing, and the dotted path connects camera centers. Preview time and zoom, adjust the move, and export the track as JSON.

## Run

From this directory run `python3 -m http.server 8000 --bind 127.0.0.1` and open <http://localhost:8000>. The editor needs a modern browser. It runs locally with no package installation or service calls.

## Try a crane-in

1. Select **Keyframe 2**, set **Zoom** to **2.5**, and choose **Apply keyframe**.
2. Scrub from 0 to 2 seconds. The frame tightens as the camera approaches the middle dock.
3. Change that keyframe’s outgoing easing to **Hold** and apply it. The camera holds its position until the final cut.
4. Choose **Export JSON** to save the track. Edits live in the current tab.

Times are seconds. Positions use a 600 × 300 stage with the origin at the upper left. At 1× zoom, the framing rectangle measures 120 × 72 stage units. Smooth easing uses cubic smoothstep. The first keyframe anchors time at zero, and subsequent times must strictly increase.

Run the interpolation and input checks with `node --test track.test.mjs` (Node.js 20 or later).
