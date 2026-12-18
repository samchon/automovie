# packages/archetypes/src/props/household/AutoMovieArchetypeFork.ts#AutoMovieArchetypeFork.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFork.ts#AutoMovieArchetypeFork.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFork.ts#AutoMovieArchetypeFork.create #eab3588 Opened the public file, createForkArchetype, drawHandTool, declareToolHandle and the archetype compile path. -->

`create` is an archetype of a steel fork. It declares the handle, the tines on its end, the precision `grip`, the tip `face`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createForkArchetype.ts#createForkArchetype`, which calls:

- `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle`, given the handle length as law terms; its length, held run, radius and hold place are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The tines' size is a constant. The meshes, part places and mass properties are computed by the model compiler.
