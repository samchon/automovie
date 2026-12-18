# packages/archetypes/src/props/equipment/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeGamingChip.ts#AutoMovieArchetypeGamingChip.create #1250f15 Opened the function, createGamingChipArchetype, GAMING_CHIP, declareTabletopSites, readArchetypeOperation and AutoMovieArchetype.compile. -->

A gaming chip family: one flat plastic cylinder, its pinch and two stacking sockets and its mass, returned as a compiled `AutoMovieArchetype`, with nothing moving.

`create` is a single forward to `packages/archetypes/src/internal/handheld-accessories/createGamingChipArchetype.ts#createGamingChipArchetype`. The diameter, thickness and mass come from `handheld-accessories/GAMING_CHIP.ts#GAMING_CHIP`; the sites are data from `handheld-accessories/declareTabletopSites.ts#declareTabletopSites`; `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler); and `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` returns the value or throws the refusal. The only arithmetic halves the chip's own diameter into the cylinder's radius. Solids, frames and mass properties are the compiler's work.

The wrapper around the compiled chip is the `AutoMovieArchetype` constructor: `AutoMovieCoreCompiledModel.prepare` (model compiler), one `pose` with an empty state, and `createArchetypeBody`'s copy of the mass record.
