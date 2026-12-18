# packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt #d1539df Opened the function, beltMovingWalkwayArchetype, declareBoxes, readArchetypeOperation, the plate constant and the archetype compile path. -->

`belt` is an archetype family for a walkway's moving part. It declares the pallet band as one box with a `band` surface and a mass per metre, and states no motion: what carries riders is the motion compiler's work. It returns `AutoMovieArchetype<"band", BeltDimension>`.

It calls `packages/archetypes/src/internal/passenger-conveyance/beltMovingWalkwayArchetype.ts#beltMovingWalkwayArchetype`, which reads the given walkway's compiled `length` and `width` and passes them on unchanged:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) is asked for a belt with no free dimension.
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes` rearranges the one row.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler), whose result `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` unwraps.

The mass along the band, from the stated mass per metre, and the site's frame are computed by the model compiler.
