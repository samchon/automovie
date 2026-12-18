# packages/archetypes/src/gym/AutoMovieArchetypeDumbbell.ts#AutoMovieArchetypeDumbbell.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeDumbbell.ts#AutoMovieArchetypeDumbbell.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeDumbbell.ts#AutoMovieArchetypeDumbbell.create #64b23e2 Opened create, createDumbbellArchetype, declareDumbbell, the steel density constant and the archetype compile path. -->

This family function declares a dumbbell, a steel handle with a cylinder head at each end, one `grip` and a mass, and returns it as an `IConstruction`. It holds no motion.

The body forwards to `packages/archetypes/src/internal/load-models/createDumbbellArchetype.ts#createDumbbellArchetype`. That function lets `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) pick the handle's length, its thickness and the mass, has `packages/archetypes/src/internal/load-models/declareDumbbell.ts#declareDumbbell` write the declaration, and passes it to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls the model compiler.

The head radius is not computed here: the declaration gives steel's density and the handle's radius as a floor, and the compiler solves it from the stated mass after weighing the handle. Each head's length is stated in its own radii. The declaration only writes the handle's two ends as halves of its drawn length, which is this dumbbell's own dimension, and its radius as half its thickness, each through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states it as a law for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). Geometry, the solved heads, inertia and the grip frame belong to the compiler.
