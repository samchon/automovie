# packages/archetypes/src/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.create #e77d878 Opened create, createBroomArchetype, drawLongImplement, declareGroundTool and the archetype compile path. -->

`create` is an archetype family that declares a standing broom: the brush head, the shaft, the floor connection, the `face` surface, the two-hand `shaft` bar and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It passes the parameters and seed to `packages/archetypes/src/internal/hand-tool-geometry/createBroomArchetype.ts#createBroomArchetype`, which calls:

- `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement`, which only names the long-tool bands, models and units, then `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/archetypes/src/internal/hand-tool-geometry/declareGroundTool.ts#declareGroundTool`, which declares head, shaft and both sites. The shaft's top and the bar's length come from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which runs `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`.

The shaft's radius is a law of its thickness given to the same `derive`, and its aperture is the thickness itself. The shaft's lower end on the head, the meshes, the mass properties and the site frames are computed by the model compiler.
