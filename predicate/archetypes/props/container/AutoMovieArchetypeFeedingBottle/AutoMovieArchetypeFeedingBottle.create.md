# packages/archetypes/src/props/container/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.create #87f6d37 Opened the public file, createFeedingBottleArchetype with the barrel and teat constants, and the archetype compile path. -->

`create` is an archetype of a feeding bottle. It declares the barrel, the teat on it, a `grip` handle, a `teat` socket, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createFeedingBottleArchetype.ts#createFeedingBottleArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored height and mass and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the barrel's height under the teat.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The radii are constants. The meshes, part places and mass properties are computed by the model compiler.
