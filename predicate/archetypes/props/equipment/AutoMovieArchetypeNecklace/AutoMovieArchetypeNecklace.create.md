# packages/archetypes/src/props/equipment/AutoMovieArchetypeNecklace.ts#AutoMovieArchetypeNecklace.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeNecklace.ts#AutoMovieArchetypeNecklace.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeNecklace.ts#AutoMovieArchetypeNecklace.create #6c82301 Opened the function, createNecklaceArchetype, its band, unit and constant tables, the two Core services it calls and AutoMovieArchetype.compile. -->

A necklace family for a chain with a pendant and a ribbon with a medal. It declares a closed path for the loop, a disc, their two connections, the `wear`, `front`, `opening` and two hold sites and the object's mass and material, and it returns `AutoMovieArchetype.IConstruction`. It declares no motion.

The method forwards `params` and `seed` to `packages/archetypes/src/internal/handheld-accessories/createNecklaceArchetype.ts#createNecklaceArchetype`. That helper takes `NECKLACE_BANDS`, `NECKLACE_UNITS`, `NECKLACE_PIECES`, `NECKLACE_CLASP` and `NECKLACE_SIDE` as data and calls:

- `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), which picks the bands of the kind and admits or draws length, breadth, disc and mass.
- `@automovie/core#AutoMovieCoreGeometry.ellipseSemiAxisRamanujan1` (Core geometry), which solves the front-to-back semi-axis of the ellipse from the perimeter and the half breadth.
- `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler), which evaluates the loop's depth as twice that semi-axis and the opening's width and height as breadth and depth less the thread on both sides.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which gives the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler).

The halves of the breadth, the solved depth and the drawn disc diameter, used as the axis given to the ellipse service, the path's radii, the disc's radius and its reach from the loop, are laws written by `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` for that `derive`. What remains in the helper restates constants: the two constant grip angles turned from radians to degrees, the anchor station's angle measured from the loop's back rather than from `+X`, and twice the constant thread radius as the grip aperture. None of these changes with a body, a scene or a neighbouring part. The path, the placements on it, the frames and the mass properties come from the model compiler.

The compiled necklace then enters the `core/AutoMovieArchetype.ts#AutoMovieArchetype` constructor. There `AutoMovieCoreCompiledModel.prepare` (model compiler) gives the reader whose `pose` at no travel is unwrapped by `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and `model-assembly/createArchetypeBody.ts#createArchetypeBody` copies the body figures field by field.
