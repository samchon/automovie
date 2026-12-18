# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageWorm.ts#AutoMovieArchetypeStageWorm.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageWorm.ts#AutoMovieArchetypeStageWorm.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageWorm.ts#AutoMovieArchetypeStageWorm.create #cd63d3d Traced the worm draw, iron mass group, stacked rods and compiled rest model. -->

The worm family selects `worm` via `internal/hand-tool-geometry/createStageWormArchetype.ts#createStageWormArchetype`. The adjacent `drawLongImplement.ts#drawLongImplement` and its `option` state the bands for `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. The sibling `declareStageWorm.ts#declareStageWorm` groups the coil and socket under one iron mass and gives `declareStageFieldImplement.ts#declareStageFieldImplement` the ordered rods and held staff. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` evaluates staff radius, remaining height and bar aperture. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` places the rods, resolves contacts and distributes mass. The adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction`.
