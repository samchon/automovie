# packages/archetypes/src/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.create #1dbdb1e Opened create, createFishingRodArchetype, drawLongImplement, the rod models and grip constant and the archetype compile path. -->

`create` is an archetype family for a spinning rod standing on its butt: one rod, the butt `grip`, the `tip` surface and the mass. It has no motion and returns `IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createFishingRodArchetype.ts#createFishingRodArchetype`, which lets `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) select a read rod and its thickness from the description `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement` writes, then compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The declaration gives the rod the drawn length, and its radius is a law of its thickness given to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The grip's middle sits half the constant 0.12 m grip above the butt, arithmetic on a constant alone. The compiler builds the mesh, weighs the rod and frames both sites.
