# packages/archetypes/src/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.create #a8283f1 Opened the function, createSkiArchetype, declareSki, SKI_BANDS, SKI_LENGTHS, SKI_UNITS, SKI_STANCE, SKI_WIDTH, AutoMovieArchetypeBand, AutoMovieArchetypeUnits, createArchetypeBand and the archetype compile path. -->

An alpine ski is declared as a forebody and an afterbody box meeting at the waist, with the stance, the base contact, two edge ledges and a mass. The family states no motion, and the function returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createSkiArchetype.ts#createSkiArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one of four listed lengths in `SKI_LENGTHS` and draws thickness and mass from `SKI_BANDS`, built through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. These are the family's read data.
- `packages/archetypes/src/internal/sport-implements/declareSki.ts#declareSki` builds the declaration. The half bodies' widths are means of the constant tip, waist and tail widths, and the contact length is twice the constant stance setback. The one figure that follows a drawn value, half the length, is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the instance is then prepared by `AutoMovieCoreCompiledModel.prepare` with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Meeting the two bodies end to end, placing the stance frames and computing inertia are model compiler work.
