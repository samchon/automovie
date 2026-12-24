---
name: drawing
description: Keeps every draw path on one derivation, places compiler frame samples and checks both.
---

# Drawing

## Derive each value once

A surface reaches the screen as an unsplit mesh, morph region pieces, a live edit and the export. A viewer sees a seam or a shading jump wherever two of these derive one value differently, so request the same prepared attributes for all of them.

- Shade a mesh before splitting it into pieces, so every copy of a seam vertex receives one value.
- Match omitted normals to the installed Three release's `BufferGeometry.computeVertexNormals` over the binary32 positions, whose partial sums can absorb a small face that a binary64 sum keeps.
- Ray checks and collisions do not see a function that moves vertices on the GPU, so bind it with `bindVertexDeformations` and name that surface as unread.
- Read the views of a prepared template in place. A reader that copies or disposes of one forces every other reader to upload a copy. Detach an instance's mutable buffers on its first write.

## Place one second

Placing a second writes the compiler's sample to the scene, for playback, seeking, capture and encoding alike. Read only the rig and the sample, and never branch on an action, a kind of body or a body part. Only a guide pass whose output format names body parts, such as OpenPose, may read those names.

When a placed pose is wrong, correct the declaration or the compiler service that produced it. Never offset, smooth or solve a pose while placing it, and never substitute a frame grid of your own.

- Take the frame count and seconds from one published grid: encoded for captions, sequences and stills, edited production for drawn video with cuts, and presentation for takes and timeline controls. Only the last includes the exact end.
- Apply the expression before the pose, and take the contacts and strain of a skin from the geometry service over both.
- After writing bones or morph influences outside the pose writer, invalidate the pose of each affected skinned mesh.
- Place the drawn second again after sampling shutter times or trails.
- A seek replaces the placement in use, even while a pass of the earlier one is pending.
- Restore the rest vertices when a contact ends, and test a contact through separated, overlapping and separated poses.
- Upload only what changed. An unchanged repeat uploads nothing.

## Verify

Judge what the viewer, the capture or a recipient reads, never the arrays one path wrote.

- Compare drawing with a reimport through Three's `GLTFLoader`, and check the arithmetic against an independent reference, because two consumers of the same prepared buffers can agree on a wrong value. Require equal binary32 values where both sides narrow the same binary64 value, and allow one binary32 spacing where one side first divides by a length.
- Include split morph regions, repeated indices, reversed winding and unreferenced vertices.
- Require that reading a frame of a prepared motion runs no solve, search or integration. Only a live pose solves its contacts, when no kept result fits.
- Check a cut between output samples, and a duration that is not a whole number of frames on both sides of its last frame.
- An in-memory test never uploads, so call the attribute's `onUploadCallback` before checking a partial upload.
