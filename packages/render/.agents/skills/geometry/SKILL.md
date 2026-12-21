---
name: geometry
description: Keeps drawn, edited and exported geometry on one derivation and shares prepared buffers safely.
---

# Drawn geometry

A surface reaches the screen through several paths: an unsplit mesh, morph region pieces, a live rest-shape edit and the export. A viewer sees a seam or a shading jump wherever two paths derive one value differently.

## Derive each value once

Request the same prepared attributes from the [compiler](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) for drawing, live edits and export. Changing topology or rest positions is a new compiler input. Keep the following checks at the attribute owner.

- For omitted normals, check compatibility with Three r187 `BufferGeometry.computeVertexNormals` over the binary32 positions the upload holds. Its binary32 partial sums can absorb a small face that a binary64 sum keeps.
- Shade a mesh before splitting it into pieces, so every copy of a seam vertex receives one value.
- Shade a live edit with the same function and topology as a fresh preparation of the edited arrays.
- Keep the derivative tangent frame on normal-mapped and deforming surfaces. Compute vertex tangents only for an indexed rigid anisotropic mesh with UVs and neither morph targets nor a normal map.

Run the [differential checks](../verification/SKILL.md#differential-checks) against the shared result and both readers.

## Share prepared buffers

- A prepared template shares immutable typed views among its instances and uploads them by reference. Read them in place. A reader that boxes or retires a view takes the by-reference upload from every other reader.
- Detach an instance's mutable buffers on its first write and reuse them afterwards. Siblings keep the template, and a repeated edit detaches no buffer.
- Upload changed binary32 values only. Upload nothing for an unchanged buffer. `writeRestShapeGeometry` decides between a full and a partial upload.
- Upload a changed span as a range only after the first full upload. Never narrow a pending full upload. Read resource readiness before choosing a partial transfer.

## Narrow at one boundary

Use the prepared binary32 positions, normals and morph deltas directly for upload. A comparison needs zero tolerance where both sides narrow the same binary64 value and one binary32 spacing where one side first divides by a binary64 length. State the derivation beside the constant.
