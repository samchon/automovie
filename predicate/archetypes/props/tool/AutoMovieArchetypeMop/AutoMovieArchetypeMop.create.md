# packages/archetypes/src/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.create #315ddb2 Opened create, createMopArchetype, drawLongImplement, declareGroundTool and the archetype compile path. -->

This family function declares a mop standing on its pad, with a two-hand `shaft` bar, fixed `upperGrip` and `lowerGrip` handles, the `face` and a mass. It contains no motion.

The body calls `packages/archetypes/src/internal/hand-tool-geometry/createMopArchetype.ts#createMopArchetype`. There `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws from what `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement` names; `packages/archetypes/src/internal/hand-tool-geometry/declareGroundTool.ts#declareGroundTool` declares the pad, shaft and two common sites, asking `AutoMovieCoreModelCompiler.derive` for the shaft's end and bar length; and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands everything to the model compiler.

The two hand stations are declared as constant shares, 0.73 and 0.53, of the shaft part, so the compiler places them along whatever shaft was drawn. It also builds the meshes, mass properties and frames.
