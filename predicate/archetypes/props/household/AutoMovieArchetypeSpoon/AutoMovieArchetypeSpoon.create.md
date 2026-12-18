# packages/archetypes/src/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create #27c4a37 Opened the public file, createSpoonArchetype, drawHandTool, declareToolHandle and the archetype compile path. -->

`create` is an archetype of a steel spoon. It declares the handle, a disc bowl past its end, the precision `grip`, the bowl `face`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createSpoonArchetype.ts#createSpoonArchetype`, which calls:

- `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle`, the handle and its hold.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the handle's figures and the bowl's centre.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bowl radius is a constant. The meshes and mass properties are computed by the model compiler.
