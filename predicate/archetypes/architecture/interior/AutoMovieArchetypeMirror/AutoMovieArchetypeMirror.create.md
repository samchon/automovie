# packages/archetypes/src/architecture/interior/AutoMovieArchetypeMirror.ts#AutoMovieArchetypeMirror.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMirror.ts#AutoMovieArchetypeMirror.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMirror.ts#AutoMovieArchetypeMirror.create #6183a17 Opened the function, createMirrorArchetype, declareMirror, MIRROR_BANDS, MIRROR_SIZES, MIRROR_UNITS, MIRROR_ESTIMATES and the archetype compile path. -->

`create` is an archetype family of two kinds. It declares a framed wall mirror in one of its standard sizes, or a standing mirror on two feet, with the `face` surface, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createMirrorArchetype.ts#createMirrorArchetype`, which states the kind and size choices over `MIRROR_BANDS` and `MIRROR_SIZES` and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions and the size.
- `packages/archetypes/src/internal/mounted-fixtures/declareMirror.ts#declareMirror`, which builds the declaration. The frame's outer width and height and the standing panel's height over its feet are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The panel's thickness and the feet's height are authored constants. The part places and mass properties are computed by the model compiler.
