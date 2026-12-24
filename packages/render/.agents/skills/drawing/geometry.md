# Drawn geometry

A surface reaches the screen as an unsplit mesh, morph region pieces, a live edit and the export. A viewer sees a seam or a shading jump wherever two of these derive one value differently, so request the same prepared attributes for all of them.

- Shade a mesh before splitting it into pieces, so every copy of a seam vertex receives one value.
- Match omitted normals to the installed Three release's `BufferGeometry.computeVertexNormals` over the binary32 positions, whose partial sums can absorb a small face that a binary64 sum keeps.
- Ray checks and collisions do not see a function that moves vertices on the GPU, so bind it with `bindVertexDeformations` and name that surface as unread.
- Read the views of a prepared template in place. A reader that copies or disposes of one forces every other reader to upload a copy. Detach an instance's mutable buffers on its first write.

## Verify

Judge what the viewer, the capture or a recipient reads, never the arrays one path wrote.

- Compare drawing with a reimport through Three's `GLTFLoader`, and check the arithmetic against an independent reference, because two consumers of the same prepared buffers can agree on a wrong value. Require equal binary32 values where both sides narrow the same binary64 value, and allow one binary32 spacing where one side first divides by a length.
- Include split morph regions, repeated indices, reversed winding and unreferenced vertices.
