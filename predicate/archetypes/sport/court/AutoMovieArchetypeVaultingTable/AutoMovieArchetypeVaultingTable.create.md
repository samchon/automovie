# packages/archetypes/src/sport/court/AutoMovieArchetypeVaultingTable.ts#AutoMovieArchetypeVaultingTable.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeVaultingTable.ts#AutoMovieArchetypeVaultingTable.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeVaultingTable.ts#AutoMovieArchetypeVaultingTable.create #c0e76a6 Opened the function, createVaultingTableArchetype, declareVaultingTable, VAULTING_TABLE_BANDS and the archetype compile path. -->

An archetype family for the vaulting table: base plate, column and padded top, one `surface` site and a mass. The return is `AutoMovieArchetype.IConstruction`, with no motion.

`create` only calls `packages/archetypes/src/internal/sport-implements/createVaultingTableArchetype.ts#createVaultingTableArchetype`. That draws the men's or women's height, length, width and mass through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) from `VAULTING_TABLE_BANDS`.

`packages/archetypes/src/internal/sport-implements/declareVaultingTable.ts#declareVaultingTable` then states the parts with no arithmetic on any drawn figure: the plate and top take width and length as they are, the drawn height is where the top's upper face connects, and the column is a strut from the plate's top anchor to the top's underside anchor, so its run is never written down. The column radius halves a constant.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which computes the column's length, every placement and the inertia; the object is assembled with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
