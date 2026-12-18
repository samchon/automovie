# packages/archetypes/src/props/container/AutoMovieArchetypeZipperPouch.ts#AutoMovieArchetypeZipperPouch.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeZipperPouch.ts#AutoMovieArchetypeZipperPouch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeZipperPouch.ts#AutoMovieArchetypeZipperPouch.create #b9fc145 Opened the public file, createZipperPouchArchetype with its constants, readArchetypeOperation and the archetype compile path. -->

`create` is an archetype of one zipper pouch. It declares the pouch boards, the slider and tab, four lips a side as repeats whose hinges follow the passing slider, the `zipper` slider, the `thumb`, `index` and `brace` surfaces, mass and material. It states no motion and returns the built `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/handheld-accessories/createZipperPouchArchetype.ts#createZipperPouchArchetype`, which calls:

- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, which unwraps the admitted result.

Every size is an authored constant. The repeated lips, their passing follow and the mass properties are computed by the model compiler.
