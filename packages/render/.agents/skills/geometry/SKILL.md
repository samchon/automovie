---
name: geometry
description: Keeps drawn, edited and exported geometry on one derivation and shares prepared buffers safely.
---

# Drawn geometry

A surface reaches the screen through several paths: an unsplit mesh, morph region pieces, a live rest-shape edit and the export. A viewer sees a seam or a shading jump wherever two paths derive one value differently.

## Derive each value once

Give each derived attribute one function, and call it from every path that produces the attribute. A second implementation that matches "up to rounding" diverges exactly where rounding decides.

- Shade omitted normals with Three r187 `BufferGeometry.computeVertexNormals` over the binary32 positions the upload holds. It adds each face's cross product into binary32 partial sums, which can absorb a small face that a binary64 sum keeps.
- Shade a mesh before splitting it into pieces, so every copy of a seam vertex receives one value.
- Shade a live edit with the same function and topology as a fresh preparation of the edited arrays.
- Keep the derivative tangent frame on normal-mapped and deforming surfaces. Compute vertex tangents only for an indexed rigid anisotropic mesh with UVs and neither morph targets nor a normal map.

The export repeats this arithmetic without Three. Change both together and prove them equal with the [differential checks](../verification/SKILL.md#differential-checks).

## Share prepared buffers

- A prepared template shares immutable typed views among its instances and uploads them by reference. Read them in place. A reader that boxes or retires a view takes the by-reference upload from every other reader.
- Detach an instance's mutable buffers on its first write and reuse them afterwards. Siblings keep the template, and a repeated edit detaches no buffer.
- Compare a live edit with the stored binary32 values, and upload nothing for an unchanged buffer.
- Upload a changed span as a range only after the first full upload, and never narrow a pending full upload. A span over half the buffer uploads in full.

## Narrow at one boundary

Positions, normals and morph deltas narrow to binary32 at upload. Derive each tolerance from that narrowing: zero where both sides narrow the same binary64 value, one binary32 spacing where one side first divides by a binary64 length. State the derivation beside the constant.
