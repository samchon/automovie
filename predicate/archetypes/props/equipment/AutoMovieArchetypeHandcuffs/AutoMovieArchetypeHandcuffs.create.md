# packages/archetypes/src/props/equipment/AutoMovieArchetypeHandcuffs.ts#AutoMovieArchetypeHandcuffs.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHandcuffs.ts#AutoMovieArchetypeHandcuffs.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHandcuffs.ts#AutoMovieArchetypeHandcuffs.create #0cf565e Opened the public method, createHandcuffsArchetype with its module constants, the band, model, unit and cuff-length tables, and the archetype constructor. -->

Handcuffs are an Archetype family. The method declares two closed cuffs as path and box parts, the box-to-strand connections, two hinges, two wrist sockets, a chain grip, the chain as a line, and steel mass. It returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>` and declares no motion.

`internal/wearable-geometry/createHandcuffsArchetype.ts#createHandcuffsArchetype` builds that declaration from `HANDCUFFS_UNITS`, `HANDCUFFS_BANDS` and `HANDCUFFS_MODELS`, which are data; the bands come from `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` through `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`, which records a range. `HANDCUFFS_CUFF_LENGTH`, the lock box length and the model chains are arithmetic among the family's own read figures. Its local `half` function writes one strand's path record.

`AutoMovieCoreModelCompiler.draw`, the Model compiler, settles the model, perimeter, chain and mass. `AutoMovieCoreModelCompiler.derive` computes the bore radius from the perimeter, the strand centreline radius, the pivot offset, the half chain and the overall length. The remaining values negate or double those results and family constants.

`core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the record to `AutoMovieCoreModelCompiler.compile`, which solves placement and joints. Its constructor reads the model through `AutoMovieCoreCompiledModel.prepare`, takes the rest pose through `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and copies mass and site records in `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
