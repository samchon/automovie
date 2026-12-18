# packages/archetypes/src/props/household/AutoMovieArchetypePotteryWheel.ts#AutoMovieArchetypePotteryWheel.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypePotteryWheel.ts#AutoMovieArchetypePotteryWheel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypePotteryWheel.ts#AutoMovieArchetypePotteryWheel.create #0e898e3 Opened the public file, createPotteryWheelArchetype with its constants, readArchetypeOperation and the archetype compile path. -->

`create` is an archetype of one potter's wheel. It declares the column, head, clay lump and wall, the turning `head` crank, the `raise` slider, the `outside` and `inside` sockets, mass and material. It states no motion and returns the built `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/handheld-accessories/createPotteryWheelArchetype.ts#createPotteryWheelArchetype`, which calls:

- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, which unwraps the admitted result.

Every size is a recipe constant. The meshes, joint frames and mass properties are computed by the model compiler.
