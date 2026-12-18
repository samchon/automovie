# packages/archetypes/src/props/household/AutoMovieArchetypeTableware.ts#AutoMovieArchetypeTableware.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTableware.ts#AutoMovieArchetypeTableware.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTableware.ts#AutoMovieArchetypeTableware.create #bc221d8 Opened the public file, createTablewareArchetype with drawTableware and the rim table, and the archetype compile path. -->

`create` is an archetype of a plate, platter or saucer. It declares one slab, its `top`, two rim pinches, the `underside`, mass and ceramic material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/tableware-geometry/createTablewareArchetype.ts#createTablewareArchetype`, which calls:

- `packages/archetypes/src/internal/tableware-geometry/createTablewareArchetype.ts#drawTableware`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and takes the model's figures.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes a round piece's radius.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
