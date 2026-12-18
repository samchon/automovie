# packages/archetypes/src/props/household/AutoMovieArchetypeBook.ts#AutoMovieArchetypeBook.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeBook.ts#AutoMovieArchetypeBook.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeBook.ts#AutoMovieArchetypeBook.create #c644908 Opened the public file, createBookArchetype with its leaf constant, drawStationery, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a closed book. It declares back and front covers with one leaf between them, the cover `hinge` and leaf `page` joints, the `page-edge`, `grip`, `face` and `edge` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createBookArchetype.ts#createBookArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/drawStationery.ts#drawStationery`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the front cover's thickness, and `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states the back cover's half thickness for it.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The leaf takes the thinnest paper band's value. The meshes, joint frames and mass properties are computed by the model compiler.
