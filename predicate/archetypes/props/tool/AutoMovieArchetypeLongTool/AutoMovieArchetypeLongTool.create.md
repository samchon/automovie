# packages/archetypes/src/props/tool/AutoMovieArchetypeLongTool.ts#AutoMovieArchetypeLongTool.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeLongTool.ts#AutoMovieArchetypeLongTool.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeLongTool.ts#AutoMovieArchetypeLongTool.create #11b8795 Opened create, createLongToolArchetype, the ten kind creators, drawLongImplement, declareGroundTool, the field-implement, throwing and fishing rod declarations and the archetype compile path. -->

`create` reads a saved long implement recipe and builds the tool of its `kind`: a broom, mop, shovel, forest axe, fishing rod, sponge and rammer, worm, trail handspike, sling or atlatl. It returns `IConstruction` and states no motion.

It only calls `packages/archetypes/src/internal/hand-tool-geometry/createLongToolArchetype.ts#createLongToolArchetype`, which refuses an unknown kind through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` and otherwise calls that kind's creator: `createBroomArchetype`, `createMopArchetype`, `createShovelArchetype`, `createForestAxeArchetype`, `createFishingRodArchetype`, `createStageSpongeRammerArchetype`, `createStageWormArchetype`, `createStageTrailHandspikeArchetype`, `createStageSlingArchetype` or `createStageAtlatlArchetype`, all in `packages/archetypes/src/internal/hand-tool-geometry/`. Followed to the end:

- Each asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for the dimensions, on the request `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement` states: every kind's bands and model figures as data, so a dimension only another kind has is refused.
- Each states its parts, sites and physics: the ground tools with `packages/archetypes/src/internal/hand-tool-geometry/declareGroundTool.ts#declareGroundTool`, the field gun's implements with `packages/archetypes/src/internal/hand-tool-geometry/declareStageFieldImplement.ts#declareStageFieldImplement`, and the throwers with `declareStageSling` and `declareStageAtlatl`.
- Every run of a shaft, height or distance that follows from a drawn dimension is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The sling's hand is an anchor cast from the pouch with a derived stop. The other figures restate a part's own drawn size or are the family's constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

Mesh, placements, casts, site frames and mass properties are the model compiler's.
