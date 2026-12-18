# packages/archetypes/src/props/household/AutoMovieArchetypeLadle.ts#AutoMovieArchetypeLadle.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLadle.ts#AutoMovieArchetypeLadle.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLadle.ts#AutoMovieArchetypeLadle.create #13d3fb1 Opened the public file, createLadleArchetype, drawHandTool, declareToolHandle and the archetype compile path. -->

`create` is an archetype of a steel ladle. It declares the handle, a round bowl on its end, the precision `grip`, the bowl `face`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createLadleArchetype.ts#createLadleArchetype`, which calls:

- `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values, the bowl diameter among them, and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the bowl radius.
- `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle`, whose handle length is the overall length less the bowl, computed by the same law operation.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
