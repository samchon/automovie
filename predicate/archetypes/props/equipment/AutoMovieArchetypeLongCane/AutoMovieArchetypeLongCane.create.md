# packages/archetypes/src/props/equipment/AutoMovieArchetypeLongCane.ts#AutoMovieArchetypeLongCane.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLongCane.ts#AutoMovieArchetypeLongCane.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLongCane.ts#AutoMovieArchetypeLongCane.create #930c052 Opened the function, createLongCaneArchetype, its band, grip and unit tables, the Core draw and derive and AutoMovieArchetype.compile. -->

A long white cane family with free length, diameter and mass. It declares a red foot, a white shaft and a black grip, the grip and floor sites, as `AutoMovieArchetype.IConstruction`; sweeping it ahead of a walker is not part of the family.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createLongCaneArchetype.ts#createLongCaneArchetype`. The three sizes are drawn by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `LONG_CANE_BANDS`, with `LONG_CANE_UNITS` and `LONG_CANE_GRIP` as data. The grip's diameter is a multiple of the shaft's, given to `AutoMovieCoreModelCompiler.derive` (model compiler). The shaft radius and the grip radius are halves of those diameters, each a law written by `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` and evaluated by `derive`.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The grip is hung from the cane's top and the white tube is stretched between the foot and the grip by anchors, so Core finds its length. The archetype wrapper reuses `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.
