# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageJacket.ts#AutoMovieArchetypeStageJacket.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageJacket.ts#AutoMovieArchetypeStageJacket.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageJacket.ts#AutoMovieArchetypeStageJacket.create #d666905 Inspected both sides, collar and slider declarations, the dimension draw and model adapter. -->

The jacket family supplies six metre bands to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` through `internal/stage-prop-geometry/createStageJacketArchetype.ts#createStageJacketArchetype`. The neighbouring `declareStageJacket.ts#declareStageJacket` describes flat panels and sleeve walls using the garment’s dimensions and wall allowance. Its `IAutoMovieModelDeclaration` names the collar holds, sleeve openings and exits, wear socket and a slider carrying the pull. The travel is a joint limit with no timed motion. The model adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction` using `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` for panel placement, slider and contact frames and physical properties.
