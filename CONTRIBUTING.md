# Contributing to Stickman Animation Toolkit

Thanks for trying this early-stage, MIT-licensed animation toolkit. Useful feedback and reproducible fixes are more valuable than stars or empty pull requests.

## Five-minute browser test

Open the [Motion Lab](https://adigoat2005-tech.github.io/stickman-animation-toolkit/demo.html) in a modern browser; no install or sign-in is needed.

1. Choose Idle, Walk, then Punch. Each selection should draw a complete figure and reset the timeline to 0.
2. Try Play/Pause at 0.5x, 1x and 2x speeds. Scrub the timeline; playback should pause and the pose should update.
3. Change the figure color, then reset. The color should update immediately; Reset returns time to zero.
4. Choose Punch and scrub to around 0.40 s. Export SVG and open the file in a browser or vector editor. It should show a single static pose.
5. Export JSON. It should describe one second of motion with schema version 1, 31 samples at 30 FPS (including both endpoints), and 11 named joints in each sample.
6. Try on a phone if possible. Check readable controls, touch scrubbing, horizontal overflow, and export behavior. Physical mobile-device testing is not yet verified by the maintainer.

The walk cycle is in-place, not physical locomotion. Punch is a simplified practice motion, not a contact/collision simulation. The target-offset readout is an IK residual in arbitrary units; a nonzero value can be expected for an unreachable target.

## Report feedback

- [Open an issue](https://github.com/adigoat2005-tech/stickman-animation-toolkit/issues/new), after checking for an existing report.
- Bug report: include browser/OS/device, selected preset, exact time or steps, expected behavior, actual behavior, and optional screenshot or exported JSON.
- Feature idea: explain your real workflow, the missing capability and a small example. Helpful areas include better rig poses, motion authoring, additional export formats and documentation.
- Do not post passwords, private project files, copyrighted assets, personal data or unrelated log files.

## Develop and submit a change

Use Node.js 20+; there are no runtime dependencies.

```sh
git clone https://github.com/adigoat2005-tech/stickman-animation-toolkit.git
cd stickman-animation-toolkit
npm run build
npm test
npm run demo
```

The demo build regenerates `demo.html` from `src/index.js` and `examples/demo-template.html`. Change those sources rather than editing generated HTML alone. Test the live/local demo and add regression coverage for changes. Blender 4.3.2 can turn the exported JSON into animated editable mesh objects; see README for the command.

For a pull request, explain the real problem, what changed, test commands/results and any limitations. Include an example for API changes. Preserve the MIT scope and do not add third-party assets without appropriate rights; no original series assets or private files. Avoid unrelated changes and do not submit manufactured engagement. If reporting AI-assisted work, describe the assistance accurately.

The maintainer reviews contributions as time permits; a report is not a promise of immediate implementation.
