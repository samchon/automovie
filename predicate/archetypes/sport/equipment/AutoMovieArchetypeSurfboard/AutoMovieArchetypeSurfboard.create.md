# packages/archetypes/src/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create #2502c05 Opened the function, createSurfboardArchetype, SURFBOARD_BANDS, SURFBOARD_MODELS, SURFBOARD_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a shortboard lying flat: one composite box, the deck, paddling and stance surfaces, the carry grip, the two lower rail ledges and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/wearable-geometry/createSurfboardArchetype.ts#createSurfboardArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks one board's figures from `SURFBOARD_MODELS` and draws the mass from `SURFBOARD_BANDS`, in the units of `SURFBOARD_UNITS`.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), for each surface patch's offset and size that is a share of the board's width or length.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The array mapping inside the function only adds the shared surface kind and deck anchor to each listed patch. The mesh, the board's placement on the floor, the mass properties and every site frame are computed by the model compiler.
