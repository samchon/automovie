# packages/archetypes/src/props/equipment/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.create #6fa810c Opened the public method, createDiveMaskArchetype, the dive mask bands and the archetype constructor. -->

The diving mask is an Archetype family: a lens box and a strap box, one offset connection between them, a face socket, a nose socket and rubber mass, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>` with no motion.

`internal/wearable-geometry/createDiveMaskArchetype.ts#createDiveMaskArchetype` reads `DIVE_MASK_UNITS` and `DIVE_MASK_BANDS`, both data, the latter recorded with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of` over `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. It writes the parts, connection and sites.

Two Core operations supply its numbers: `AutoMovieCoreModelCompiler.draw` settles width, height and mass, and `AutoMovieCoreModelCompiler.derive` widens the lens width into the strap's.

For the built mask, `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls the Model compiler's `AutoMovieCoreModelCompiler.compile`, which places lens and strap. The resulting subject reads that model with `AutoMovieCoreCompiledModel.prepare`, its unposed state with `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and its physical record with `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`, which only copies.
