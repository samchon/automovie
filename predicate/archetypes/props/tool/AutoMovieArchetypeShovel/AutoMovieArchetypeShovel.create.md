# packages/archetypes/src/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.create #7f6f695 Opened create, createShovelArchetype, drawLongImplement, declareGroundTool and the archetype compile path. -->

An archetype family for a shovel resting on its blade: blade, shaft, yoke, D grip bar, their connections, the `face`, `shaft` and `grip` sites and the mass. No motion is declared; the result is an `IConstruction`.

`create` forwards to `packages/archetypes/src/internal/hand-tool-geometry/createShovelArchetype.ts#createShovelArchetype`, which draws through `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement` and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), declares blade and shaft with `packages/archetypes/src/internal/hand-tool-geometry/declareGroundTool.ts#declareGroundTool`, and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The shaft's and grip bar's radius, the cross bar's height, the yoke's height, the shaft's top and the shaft bar's length are each a law evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. What remains is the constant grip width halved about the middle. The compiler seats the parts, meshes them and computes mass and site frames.
