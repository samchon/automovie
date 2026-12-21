---
name: frame-placement
description: Draws compiler frame samples consistently during playback, seeking and capture.
---

# Frame placement

Request the same [compiler](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) sample for playback, seeking, capture and encoding. Only the compiler maps output time to shots and evaluates motion.

## Choose the frame grid

| SDK request | Use for | Check |
| --- | --- | --- |
| Encoded | Captions, sidecars, sequences and interval stills | Check `round(duration × fps)` samples at `index / fps`, excluding the endpoint |
| Edited production | Drawn video with cuts or transitions | Each output sample carries the active entries and their mapped times |
| Presentation | Takes and timeline controls | The final sample includes the exact end |

Take the frame count and seconds from the same published grid. Test a shortened last presentation interval and a cut between output samples. Report an incompatible duration through the SDK. Never substitute a uniform grid for a refused schedule.

## Place one second

- Bind the supplied reader, morph dictionaries and pose writer when mounting the target. Traverse the scene only then. A clip swap replaces the reader and resets its cursor.
- Apply the supplied expression before the pose. Contact projection belongs to the compiler and must include the expression's effect.
- After writing bones or morph influences outside `applyPose`, call `invalidatePose` on each affected `AutoMovieRenderSkinnedMesh`.
- Place the drawn second again after sampling shutter times or trails, before reading marks, diagnostics or labels.
- Use the same issued placement for its passes. A seek replaces the active placement even if a pass is still pending.

## Skip unchanged work

- Apply the compiler's changed regions, including restorations when contact ends. Report missing restorations to the projection owner.
- Use published culling bounds. Avoid CPU skinning to reconstruct them, including during absolute morphs or divergent joint rotations.
- Upload only issued instance changes. A camera move alone leaves unchanged placements and their buffer versions intact.
