# packages/archetypes/src/sport/equipment/AutoMovieArchetypePoloMallet.ts#AutoMovieArchetypePoloMallet.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypePoloMallet.ts#AutoMovieArchetypePoloMallet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypePoloMallet.ts#AutoMovieArchetypePoloMallet.create #3ecaecf Opened the function, createPoloMalletArchetype, declarePoloMallet, POLO_MALLET_BANDS and the archetype compile path. -->

The polo mallet's archetype family. `create` states a cigar head across a cane, a wrapped grip, a wrist sling, the sites `grip`, `sling`, `head` and `face`, and a mass, as `AutoMovieArchetype.IConstruction` without any stroke or motion.

It calls `packages/archetypes/src/internal/sport-implements/createPoloMalletArchetype.ts#createPoloMalletArchetype`, whose draw of length, head length, head and grip diameters and mass is `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) over `POLO_MALLET_BANDS`.

`packages/archetypes/src/internal/sport-implements/declarePoloMallet.ts#declarePoloMallet` declares the parts. The head's radius, the grip's radius, the two ends of the head's axis and the height at which the cane gives way to the grip depend on drawn figures, so `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes them. The sling's square is made of the family's constants and hangs from the grip's end by anchor.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` then admits it through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the constructed archetype uses `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
