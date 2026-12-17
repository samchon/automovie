---
name: frame-placement
description: Chooses frame seconds, places poses at them and limits per-frame work to what changed.
---

# Frame placement

Place a frame from its second alone, so playback, a seek, a capture and the encoder draw the same picture.

## Choose the frame grid

| Grid | Use for | Seconds |
| --- | --- | --- |
| Encoded, `buildEncodedFrameTimes` | Captions, sidecars, sequences and interval stills | `index / fps` for `round(duration × fps)` frames, without the endpoint |
| Cut schedule, `AutoMovieCoreFrameClock.preparePlayback(fps).schedule(cut)` | Drawn video of a hard cut | `seconds(index)`, which keeps each shot's authored opening |
| Presentation, `AutoMovieRenderFrameGrid` | Takes and timeline controls | `index / fps`, with the last frame at the exact end |

- Use the cut schedule only when the cut's runtime equals the subject's duration. When `schedule` returns `null`, use `index / fps`.
- The last presentation interval can be shorter than `1 / fps`. Interpolate it over its actual length.
- Take the frame count and the seconds from the same grid. A whole-frame duration has one more presentation frame than encoded frames.

## Place one second

- Bind the sampler, joint readers, morph dictionaries and pose writer once per target, and traverse the scene only then. A clip swap replaces the sampler and resets its cursor. [Preparation by input](../../../../motions/.agents/skills/optimization/SKILL.md#prepare-by-input)
- Write the expression before the pose. Contact projection reads the morph influences while the pose is applied.
- After writing bones or morph influences outside `applyPose`, call `invalidatePose` on each affected `PosedSkinnedMesh`.
- Place the drawn second again after sampling shutter times or trails, before reading marks, diagnostics or labels.
- Share one placement between passes only while the second, cut entry and shot match and no other seek has run.

## Skip unchanged work

- On a mesh without strain, decide contact from region bounds before skinning a vertex or building a projector. When a pose leaves contact, restore the vertices the previous projection moved.
- Read a skin's bounding sphere, derived from its joints, for per-frame culling. After a pose change, its bounding box and `tolerance()` skin every vertex on the CPU. The sphere does too while an absolute morph is live or the weighted rotations lie too far apart.
- Leave instance buffers and their versions untouched while placements hold, including under a moving camera. Upload only the slots that moved.
