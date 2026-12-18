# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageShaftProp.ts#AutoMovieArchetypeStageShaftProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageShaftProp.ts#AutoMovieArchetypeStageShaftProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageShaftProp.ts#AutoMovieArchetypeStageShaftProp.create #9a242e6 Checked the shaft choices and the complete head, grip and compilation paths. -->

The shaft family offers pike, shuo and halberd profiles through `internal/stage-prop-geometry/createStageWeaponPropArchetype.ts#createStageWeaponPropArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` admits height. The local `share` in `declareStageWeaponProp.ts#declareStageWeaponProp` delegates shaft and handle dimensions to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The adjacent `declareStageShaftHead.ts#declareStageShaftHead` states the round strut endpoints as proportions of height and adds the halberd’s side strut. The model compiler places the ornaments and computes grip and mass properties in `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`. The family receives `AutoMovieArchetype.IConstruction` through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.
