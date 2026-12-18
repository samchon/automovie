# packages/archetypes/src/props/equipment/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.create #7e16544 Opened the public method, createCord, the cord bands and the archetype constructor. -->

A rope or a shoelace is an Archetype family: one strut lying along `X`, a handle at each end and a mass per metre of fabric, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. The line is declared at rest; laying, pulling and knotting belong to motion laws elsewhere.

`internal/textile-geometry/createCord.ts#createCord` offers the two models to the draw and writes the strut and sites. `CORD_UNITS` is data. `CORD_BANDS` records its estimates with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The two ends lie half the drawn length either side of the origin and one radius up; `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` states each half, of either sign, as a law for `AutoMovieCoreModelCompiler.derive` (model compiler).

`AutoMovieCoreModelCompiler.draw` settles the model, length, diameter and linear mass. The total mass follows from the line's length inside `AutoMovieCoreModelCompiler.compile`, the Model compiler call that `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` makes.

The cord object's own constructor obtains `AutoMovieCoreCompiledModel.prepare` for reading it, the unposed result from `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and the physical record from `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
