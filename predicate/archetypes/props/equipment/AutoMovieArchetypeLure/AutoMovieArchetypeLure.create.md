# packages/archetypes/src/props/equipment/AutoMovieArchetypeLure.ts#AutoMovieArchetypeLure.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLure.ts#AutoMovieArchetypeLure.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLure.ts#AutoMovieArchetypeLure.create #79548b2 Opened the public method, createLureArchetype, the lure bands and the archetype constructor. -->

A fishing lure is the smallest Archetype family here: one box body, one line socket at its nose and composite mass, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. Casting and drawing it through water are not declared.

`internal/handheld-accessories/createLureArchetype.ts#createLureArchetype` writes the body and socket. `LURE_UNITS` is data; `LURE_BANDS` records sourced ranges with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of`, which make their records in `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The two numeric steps are Model compiler operations: `AutoMovieCoreModelCompiler.draw` settles length and mass, and `AutoMovieCoreModelCompiler.derive` takes the body's thickness as a quarter of the length.

`core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` forwards the single part to `AutoMovieCoreModelCompiler.compile`, which resolves the nose frame. Behind the object it returns are `AutoMovieCoreCompiledModel.prepare`, `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` on an empty pose and `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`, a copy of the recorded physics and socket.
