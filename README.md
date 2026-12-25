# Stickman Animation Toolkit

**v0.1.0.** A new, original dependency-free toolkit for procedural 2D articulated stick figures. Inspired by the requirements of the earlier Codex stickman animation exercise; its original Blender files and generation scripts were unavailable, so this is not a reconstruction of that project's source. No named TEEN YAAR characters, story assets, third-party media or original demo files are included. AI-assisted development; no claim of third-party adoption.

## Try it
[Try the live Motion Lab](https://adigoat2005-tech.github.io/stickman-animation-toolkit/demo.html), or open `demo.html` in an up-to-date browser. No server or account needed. Choose idle, in-place walk, or punch; scrub the time slider, change the color, play at different speeds, and export a single SVG pose or the full sampled clip as JSON.

## Contribute

Follow the [five-minute browser test and contributor guide](CONTRIBUTING.md) to provide reproducible feedback or submit improvements.

## Develop
Requires Node.js 20+ (tested with Node 24.24.0). No install step or runtime dependencies.

```sh
npm test
npm run build
npm run demo
```

The demo command writes `out/punch.svg` and `out/punch.json`. Build regenerates the standalone HTML from the maintained source and template.

## Use as a JavaScript module
```js
import { createRig, preset, sampleClip, resolvePose, drawSVG, exportFrames } from './src/index.js';
const rig = createRig({ upperArm: 32, lowerArm: 30 });
const clip = preset('punch');
const pose = sampleClip(clip, 0.46);
const { joints, residuals } = resolvePose(rig, pose);
const image = drawSVG(rig, pose);
const animation = exportFrames(rig, clip, { fps: 30 });
```

Coordinates are x-right/y-down. Distances use arbitrary units; times use seconds. Pose contains `hip`, `leftHand`, `rightHand`, `leftFoot`, `rightFoot` as [x,y] world-space targets plus torso `lean` in radians. IK clamps unreachable targets and returns residual distances. Build custom clips via `createClip([{time:0,pose:first},{time:1,pose:last}], {loop:false,easing:'smooth'})`. Keyframes must begin at zero and increase strictly. Looped clips wrap time; use matching endpoints for a seamless loop. Blending interpolates targets, then resolves IK rather than stretching bones.

Exports: SVG supports safely validated hexadecimal color and a configurable view size; JSON schema v1 contains FPS, duration, rig, bones and sampled joint coordinates. Sample export accepts integer FPS 1–120, with a 36,000-interval cap. The final sample is at exact clip duration. For a loop it represents the first pose. No sound or video assets.

## Blender bridge
Tested against Blender 4.3.2; Python execution uses Blender's bundled runtime:
```sh
npm run demo
blender -b -t 2 --python-exit-code 1 --python tools/blender_import.py -- out/punch.json out/punch.blend
```
Open the result in Blender and use the timeline. Ten animated editable mesh objects represent the head and limbs (no skin, skeleton, camera, lighting or rendered film). The scene is generated afresh from the JSON; it is not the earlier missing demo. Only import JSON files you trust. Blender must be installed separately.

## Status & limitations
- Analytic two-bone IK; constant limb lengths; targets clamped to reach.
- Keyframe animation and smooth interpolation; three simple procedural presets.
- The punch keeps both feet planted. The walk is in-place, not root locomotion or physical foot planting.
- No physics-driven collisions, ragdoll, contact between actors, advanced choreography, automatic lip sync or professional render pipeline yet.
- Tests cover IK reach/mirroring, validation, pose blending, clip sampling, immutable inputs, hundreds of sampled poses, planted punch feet, SVG/JSON exports, and generated demo control logic. Blender export reopened and animated objects checked. The deployed desktop Chrome demo was checked for motion rendering, playback, scrubbing, color, reset and both exports; the downloaded SVG parsed and the JSON contained 31 samples at 30 FPS with 11 joints. Physical mobile-device testing remains pending.
- Source review: no dependencies, network calls, credentials or third-party assets; local JSON importer validates schema, frame count, coordinates and radius. Do not mistake the checks for a complete security audit.
- Licensed under the MIT license. See [LICENSE](LICENSE). The earlier animation demo and separate creative assets are not part of this release.
