# packages/archetypes/src/props/equipment/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCigarette.ts#AutoMovieArchetypeCigarette.create #964a641 Opened the public method, createCigaretteArchetype, drawSmoking, the smoking band table and the archetype constructor. -->

An inert cigarette proxy is an Archetype family. The method declares a filter strut and a paper strut lying along `+Z`, a pinch handle, a mouth socket, a lit-end socket and composite mass, returning `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. It moves nothing.

`internal/handheld-accessories/createCigaretteArchetype.ts#createCigaretteArchetype` calls `internal/handheld-accessories/drawSmoking.ts#drawSmoking`, which assembles the draw request from the unit, band and model tables, pairing each model name with its figures. `SMOKING_PROP_DRAW_BANDS` records the cigarette's ranges with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of` over `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The struts' radius is evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler) from the half-diameter law that `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes, and the grip aperture is the diameter.

`AutoMovieCoreModelCompiler.draw`, the Model compiler, settles length, diameter, filter length and mass. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends the declaration to `AutoMovieCoreModelCompiler.compile`, which stretches the struts between their stated ends. Behind that call the constructed object obtains its pose reader from `AutoMovieCoreCompiledModel.prepare`, checks the rest pose through `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and fills the body record from `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
