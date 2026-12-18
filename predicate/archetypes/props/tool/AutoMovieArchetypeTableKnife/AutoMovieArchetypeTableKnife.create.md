# packages/archetypes/src/props/tool/AutoMovieArchetypeTableKnife.ts#AutoMovieArchetypeTableKnife.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeTableKnife.ts#AutoMovieArchetypeTableKnife.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeTableKnife.ts#AutoMovieArchetypeTableKnife.create #3e04042 Opened create, createTableKnifeArchetype, drawHandTool, declareToolHandle, the knife models and the archetype compile path. -->

An archetype family: it declares a table knife's handle, blade, the connection between them, a precision `grip`, the edge `face` and the mass, taking the knife's measurements from a read model. It declares no motion and returns `IConstruction`.

`create` forwards to `packages/archetypes/src/internal/hand-tool-geometry/createTableKnifeArchetype.ts#createTableKnifeArchetype`. That draws the model and grip thickness with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), using `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool`; builds the handle with `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle`; and compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Handle length (overall less blade), the hold clipped to that length and the blade's thickness (a constant share of its width) are all laws evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The blade is seated through a declared connection; mesh, mass properties and site frames come from the compiler.
