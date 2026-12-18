# packages/archetypes/src/props/tool/AutoMovieArchetypeScrewdriver.ts#AutoMovieArchetypeScrewdriver.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeScrewdriver.ts#AutoMovieArchetypeScrewdriver.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeScrewdriver.ts#AutoMovieArchetypeScrewdriver.create #85ca36f Opened create, createScrewdriverArchetype, drawHandTool, declareToolHandle and the archetype compile path. -->

This family function declares a screwdriver: a round handle, a thin steel shank from its top, the `grip`, the axial `face` and the mass. No motion is declared and the result is an `IConstruction`.

The body passes through to `packages/archetypes/src/internal/hand-tool-geometry/createScrewdriverArchetype.ts#createScrewdriverArchetype`. It has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draw the description from `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool`, takes handle and grip from `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle`, and hands the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The handle is what the drawn length leaves beyond the shank; on the default screwdriver that is shorter than a full 0.12 m hold, so the held run is limited. Both laws are evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`, not by this code. The shank's ends are anchors on the handle's top that the compiler places, and it computes geometry, mass properties and site frames.
