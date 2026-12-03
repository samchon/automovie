# src/scene/AutoMovieRenderFluidSurface.ts#AutoMovieRenderFluidSurface.buildSprayObject

## @evidence contracts/development/common.md#meaningful-documentation

The builder copies world positions in metres, sizes in metres and dimensionless age ratios into the point cloud's `position`, `aSize` and `aAge` attributes. It records the supplied step and particle count. The sphere for packed positions uses their box centre and reaches the farthest uploaded point. An empty packed cloud has a zero sphere at the origin. The builder hides an empty cloud, borrows the supplied material and owns its geometry and any default material it creates.

## @evidence contracts/development/implementation.md#principled-implementation

Each packed attribute has exactly one item per particle, including zero items for an empty sample. Writing the five scalars per particle into the owned Float32 buffers rounds each at the same precision Three reads, with positions, sizes and ages sharing the sample's order. A compatible buffer clears its partial ranges and advances its version so Three can upload the whole buffer. A change of length or layout, a replaced attribute or a replaced array gets new owned storage. For packed non-indexed positions the upload uses Three's Box3 to accumulate the extrema from the same rounded coordinates it writes, then uses the Box3 centre and Three's squared distance to find the farthest point. A position morph, an index, incompatible position count or a non-finite centre uses native sphere calculation. Visibility depends on particle count.

## @evidence contracts/development/implementation.md#efficient-algorithms

The builder binds three attribute slots before its first upload. Each upload sizes the slots from the particle count, then traverses the bounded sample once to write the values directly. The slots reuse compatible attribute objects and their backing arrays, including on consecutive empty samples. The box uses constant storage and consumes the rounded positions as they are produced. The radius still needs one pass through the packed positions because its centre depends on the whole sample. The six-frame Motion fixture exercises counts of one, one, zero, zero, one and one, keeping nine native attribute objects and arrays across those uploads while eliminating eighteen intermediate arrays and twenty staged scalar copies. Three's box pass would reread four vertices (twelve scalars) across those frames. The builder retains one current buffer per slot and disposes its geometry and owned material on retirement.

# src/scene/AutoMovieRenderFluidSurface.ts#AutoMovieRenderFluidSurface.buildFluidSurfaceObject

## @evidence contracts/development/common.md#meaningful-documentation

The builder binds one engine-derived fluid domain to a Three mesh. It copies its positions in world metres, normals, UVs and horizontal flow in metres per second into its own Float32 attributes and its triangles into packed unsigned indices. An update from a different domain throws before changing the mesh. Compatible vertex and index attributes and their arrays receive new values in place. The surface borrows a supplied material and owns its default material and geometry. Flow metadata remains available to supplied shaders.

## @evidence contracts/development/implementation.md#principled-implementation

Three interprets four packed vertex attributes and selects an index width from the supplied triangle indices. The index format reserves 65535 for fixed primitive restart in Uint16, so a reference of 65535 or greater requires Uint32. An attribute receives a fresh buffer when its length or layout changes or when either the installed attribute or its array belongs to a caller. An in-place copy clears partial ranges and advances the Three upload version. Replacement indices also advance the version so Three's WebGL wireframe cache can refresh across topology changes. The sphere encloses the supplied wet bounds and a surface without wet bounds is hidden.

## @evidence contracts/development/implementation.md#efficient-algorithms

The mesh owns one current Float32 buffer per vertex attribute and one packed index buffer. Updating copies each supplied scalar once and reuses compatible storage. A candidate for index reuse checks the current triangle references for the required width before copying them into the current index array. Layout or width changes use Three's native index creation. The culling sphere costs constant work from the engine's bounds. Disposing the object releases its geometry and any default material it created.
