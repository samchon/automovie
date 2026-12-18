# packages/archetypes/src/props/container/AutoMovieArchetypeBox.ts#AutoMovieArchetypeBox.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBox.ts#AutoMovieArchetypeBox.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBox.ts#AutoMovieArchetypeBox.create #a7b5281 Opened the public file, createBoxArchetype with declareBar and the bar constants, and the archetype compile path. -->

`create` is an archetype of a cardboard carton. It declares the box, optional round side handles on mounts, the `left`, `right`, `top` and `front` sites, mass with load and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createBoxArchetype.ts#createBoxArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/createBoxArchetype.ts#declareBar`, one side's bar and mounts, placed from the box's face by constant offsets.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which adds the load to the carton's mass.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
