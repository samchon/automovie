# Draw a surface

Draw every subject from its declared surface properties on one path. Offer the cartoon style to every subject.

Choose the [simplest standard shading](../../../../../.agents/skills/optimization/work.md#method) that shows the requested appearance. Never simulate its cause.

Correct the declared property or the step that misreads it. Never add an offset, light, pass or option for one picture.

## Mesh attributes

Use the same prepared attributes for the unsplit mesh, morph region pieces, live edits and export. Shade before splitting; give every copy of a seam vertex the same value.

When normals are omitted, require the exported normals to match `BufferGeometry.computeVertexNormals` for the installed Three release on binary32 positions. Preserve binary32 rounding in partial sums, including the loss of small face contributions.

[Verify the exported attributes](verification.md#exported-geometry).

## Shader edits

Register GPU vertex motion with `bindVertexDeformations`. For ray and collision checks, mark the surface unread if the CPU reader cannot reproduce the motion drawn by the current material.

Edit shaders per material through `onBeforeCompile` with a program key. If a process-wide chunk patch is necessary, expose a way to [restore it](resources.md) even on failure.

Cut the same holes in the color, shadow and guide passes.
