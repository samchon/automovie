---
name: frame-placement
description: Draws compiler frame samples consistently during playback, seeking and capture.
---

# Frame placement

Request the same [compiler](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) sample for playback, seeking, capture and encoding. Only the compiler maps output time to shots and evaluates motion.

## Choose the frame grid

| SDK request | Use for | Check |
| --- | --- | --- |
| Encoded | Captions, sidecars, sequences and interval stills | The final sample precedes the exact end |
| Edited production | Drawn video with cuts or transitions | Each output sample carries the active entries and their mapped times |
| Presentation | Takes and timeline controls | The final sample includes the exact end |

Take the frame count and seconds from the same published grid. Test a shortened last presentation interval and a cut between output samples. Report an incompatible duration through the SDK, and never substitute a grid of your own.

## Place one second

Placing a second writes the compiler's sample to the scene. Like the [general engine](../../../../../.agents/skills/project/SKILL.md#general-engine), read only the rig and the sample, and never branch on an action, a kind of body or a body part. Only a guide pass whose output format names body parts, such as OpenPose, may read those names.

When a placed pose is wrong, correct the declaration or the compiler service that produced it. Never offset, smooth or solve a pose while placing it.

- Bind a target once when mounting it, and traverse the scene only then. Placing a sample writes numbers.
- Apply the supplied expression before the pose. Take the contacts and strain of a skin from the geometry service over both, and never solve them here.
- After writing bones or morph influences outside the pose writer, invalidate the pose of each affected skinned mesh.
- Place the drawn second again after sampling shutter times or trails, before reading marks, diagnostics or labels.
- Use the same issued placement for its passes. A seek replaces the active placement even if a pass is still pending.

## Skip unchanged work

- Write only changed regions, and restore the rest vertices when contact ends.
- Use published culling bounds, including during absolute morphs and divergent joint rotations. Never reconstruct them by CPU skinning.
- Upload only issued instance changes. A camera move alone leaves unchanged placements and their buffer versions intact.
