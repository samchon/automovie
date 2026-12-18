# packages/archetypes/src/props/equipment/AutoMovieArchetypeHat.ts#AutoMovieArchetypeHat.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHat.ts#AutoMovieArchetypeHat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHat.ts#AutoMovieArchetypeHat.create #9ff7c0f Opened the function, createHatArchetype, drawWearable, the Core law evaluator and AutoMovieArchetype.compile. -->

A brimmed hat family. It declares a brim and a crown as struts, a brim pinch, the inside-crown `wear` socket and a composite mass, returning `AutoMovieArchetype.IConstruction` with no motion.

The method forwards to `packages/archetypes/src/internal/wearable-geometry/createHatArchetype.ts#createHatArchetype`. The helper builds its draw request with `wearable-geometry/drawWearable.ts#drawWearable` (the hat's bands, data only) and calls `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for width, crown width, height and mass. It calls `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for the one place that follows from a drawn size, the pinch a fixed distance inside the right brim edge. It then gives the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler).

Each of the two radii, half of its own drawn diameter, goes through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` to `AutoMovieCoreModelCompiler.derive` (model compiler), and the socket's drop inside the crown is the constant wall thickness with its sign changed. The compiler stacks the crown on the brim by anchor and computes meshes, frames and mass properties.

`compile` constructs the hat's archetype, and that constructor states nothing new: Core's `AutoMovieCoreCompiledModel.prepare` supplies the pose reader (model compiler), the rest pose is taken with `readArchetypeOperation` and the body is a copy made by `createArchetypeBody`.
