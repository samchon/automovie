# packages/archetypes/src/furniture/AutoMovieArchetypeShowcase.ts#AutoMovieArchetypeShowcase.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeShowcase.ts#AutoMovieArchetypeShowcase.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeShowcase.ts#AutoMovieArchetypeShowcase.create #3150986 Opened the function, createShowcaseArchetype with declareShowcase, SHOWCASE_MODELS, SHOWCASE_UNITS and the archetype compile path. -->

`create` is an archetype family for a catalogue display case. It declares one box, its ground connection, the `top` surface, the customer-side `edge` ledge, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/storage-mechanisms/createShowcaseArchetype.ts#createShowcaseArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which selects the catalogue model and takes its length and mass figures.
- `packages/archetypes/src/internal/storage-mechanisms/createShowcaseArchetype.ts#declareShowcase`, which builds the declaration from the drawn figures and the catalogue's fixed height and depth.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The sizes are read from a maker's catalogue. The box mesh, site places and mass properties are computed by the model compiler.
