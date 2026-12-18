# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create #61216f0 Opened the function, createSwingArchetype, declareSwing, SWING_BANDS and the archetype compile path. -->

`create` is an archetype family. It declares a playground swing's fixed frame, two posts and a beam, the `ground` surface, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createSwingArchetype.ts#createSwingArchetype`, which states the bands and the constraint that the seat hang below its grips, and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions and applies the constraint.
- `packages/archetypes/src/internal/mounted-fixtures/declareSwing.ts#declareSwing`, which builds the declaration. The posts' span and places and the ground's depth are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The post and beam radii are authored constants. The strut meshes and mass properties are computed by the model compiler.
