---
name: drawing
description: Keeps every draw path on one derivation, places compiler frame samples and checks both.
---

# Drawing

## Place a frame

Placing a second writes the compiler's sample to the scene, alike for playback, seeking, capture and encoding. Read only the rig and the sample, never an action or a body part. Only a guide pass whose output format names body parts, such as OpenPose, reads those names.

- When a placed pose is wrong, correct the declaration or the compiler service that produced it. Never offset, smooth or solve a pose here.
- Let a picture depend on its second and seed alone, never on a clock or the frame drawn before it.
- Take the frame count and seconds from one published grid: encoded for captions, sequences and stills, edited production for drawn video with cuts, and presentation for takes and timeline controls. Only the last includes the exact end.
- Apply the expression before the pose, and take the contacts and strain of a skin from the geometry service over both.
- After writing bones or morph influences outside the pose writer, invalidate the pose of each affected skinned mesh.
- Place the drawn second again after sampling shutter times or trails. Let a seek replace a placement whose pass is still pending.
- Restore the rest vertices when a contact ends.

Require in a test that reading a frame of a prepared motion runs no solve, search or integration. Only a live pose solves its contacts, when no kept result fits. An in-memory test never uploads, so call the attribute's `onUploadCallback` before checking a partial upload.

## Draw a surface

A surface reaches the screen as an unsplit mesh, morph region pieces, a live edit and the export. A viewer sees a seam wherever two of these derive one value differently, so take the same prepared attributes for all of them.

- Shade a mesh before splitting it, so that every copy of a seam vertex receives one value.
- Match omitted normals to the installed Three release's `BufferGeometry.computeVertexNormals` over the binary32 positions, whose partial sums can absorb a small face that a binary64 sum keeps.
- Bind a function that moves vertices on the GPU with `bindVertexDeformations` and name that surface as unread, because ray checks and collisions do not see it.
- Cut the holes of the colour pass in every shadow and guide pass too.
- Read the views of a prepared template in place. A reader that copies or disposes of one forces every other reader to upload again. Detach an instance's mutable buffers on its first write.

Compare drawing with a reimport through Three's `GLTFLoader`, and check the arithmetic against an independent reference, because two consumers of one buffer can agree on a wrong value. Require equal binary32 values where both sides narrow the same binary64 value, and allow one binary32 spacing where one side first divides by a length. Include split morph regions, repeated indices, reversed winding and unreferenced vertices.
