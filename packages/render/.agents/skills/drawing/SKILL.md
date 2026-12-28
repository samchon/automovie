---
name: drawing
description: Keeps every draw path on one derivation, places compiler frame samples and verifies drawing and operation counts.
---

# Drawing

## Place a frame

For playback, seeking, capture and encoding, write the compiler's sample at the requested second to the scene. Read only the rig and sample, never an action or body part. For pose views, draw any rig's bones or, when requested, the named landmarks on each body whose rig or supply declares them.

- When a placed pose is wrong, correct the declaration or the compiler service that produced it. Never offset, smooth or solve a pose here.
- Let the picture of one request depend on its [inputs, second and seed](../contracts/clauses.md#calculation-accuracy-and-efficiency) alone, never on a clock or the frame drawn before it. Bound inspection work by deterministic comparison counts rather than wall-clock time, and report any pairs left unchecked.
- Take frame counts and seconds from one published grid. Use the encoded grid for captions, sequences and stills, the edited production grid for drawn video with cuts and the presentation grid for takes and timeline controls. Only the presentation grid includes the exact end.
- Apply morph weights before posing. Read skin contacts and strain from the geometry service using both morphs and pose.
- After writing bones or morph influences outside the pose writer, invalidate the pose of each affected skinned mesh.
- Restore the rest vertices when a contact ends.
- Move the surface of a staged fluid only by the waves that the motion lists, because they also bear what floats.
- Place the drawn second again after sampling shutter times or trails. Let a seek replace a placement whose pass is still pending.

Test that reading a prepared motion frame runs zero solves, searches, integrations or unnecessary compiler session opens. Solve contacts only for a live pose with no matching retained result.

## Draw a surface

Use the same prepared attributes for the unsplit mesh, morph region pieces, live edits and export. Different derivations can leave visible seams.

- Shade a mesh before splitting it, so that every copy of a seam vertex receives one value.
- Match omitted normals to the installed Three release's `BufferGeometry.computeVertexNormals` over the binary32 positions, whose partial sums can absorb a small face that a binary64 sum keeps.
- Register GPU vertex motion with `bindVertexDeformations`. Mark the surface unread because ray checks and collisions cannot see the deformation.
- Apply shader edits per material through `onBeforeCompile` with a program key. When a chunk must be patched process-wide, name one owner and expose restoration, including on failure.
- Cut the holes of the color pass in every shadow and guide pass too.
- Read the views of a prepared template in place. A reader that copies or disposes of one forces every other reader to upload again. Detach an instance's mutable buffers on its first write.

For [instancing or GPU acceleration](../../../../../.agents/skills/optimization/measurement.md#instancing-and-gpu-acceleration), apply it only after a counted analysis proves that removing the bottleneck cuts total work by a clear factor after counting setup, packing, upload, synchronization, readback, CPU remainder and release, and compare picking, bounds, shadows and transparent draw order across detail changes and seeks.

In-memory tests must simulate the first upload with the attribute's `onUploadCallback`. For instancing, withhold the next upload while repeatedly changing one hidden instance. Bound pending ranges by changed slots. Check the data sent when the instance returns, including after a full rewrite.

Guard allocations, uploads, changed slots, passes, session opens and releases on repeated frames, isolated changes and interrupted captures with permanent [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards), including a control that fails on the unoptimized path. Run no local wall-clock timing or benchmark, and report any unverified time gain or uninspected visual change as unverified.

Compare the drawing with a reimport through Three's `GLTFLoader`. Check the arithmetic against an independent reference because both readers can share a faulty buffer. Require equal binary32 values when both narrow the same binary64 value. Allow one binary32 spacing when one side first divides by a length.
