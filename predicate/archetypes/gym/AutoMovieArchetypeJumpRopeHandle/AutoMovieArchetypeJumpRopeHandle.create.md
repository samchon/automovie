# packages/archetypes/src/gym/AutoMovieArchetypeJumpRopeHandle.ts#AutoMovieArchetypeJumpRopeHandle.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeJumpRopeHandle.ts#AutoMovieArchetypeJumpRopeHandle.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeJumpRopeHandle.ts#AutoMovieArchetypeJumpRopeHandle.create #51a2082 Opened the function, createJumpRopeHandleArchetype, declareJumpRopeHandle, JUMP_ROPE_BANDS, JUMP_ROPE_HANDLES, JUMP_ROPE_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares one skipping rope handle in its mounting frame: a round barrel, the `grip`, the `cordSocket` and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createJumpRopeHandleArchetype.ts#createJumpRopeHandleArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks the handle's figures from `JUMP_ROPE_HANDLES` and draws its grip diameter from `JUMP_ROPE_BANDS`, in the units of `JUMP_ROPE_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareJumpRopeHandle.ts#declareJumpRopeHandle`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the barrel's radius and two ends. The mass is the middle of the constant mass band.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the mass properties and both site frames are computed by the model compiler.
