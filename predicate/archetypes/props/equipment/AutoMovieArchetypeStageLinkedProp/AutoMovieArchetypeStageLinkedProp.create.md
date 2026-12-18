# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageLinkedProp.ts#AutoMovieArchetypeStageLinkedProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageLinkedProp.ts#AutoMovieArchetypeStageLinkedProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageLinkedProp.ts#AutoMovieArchetypeStageLinkedProp.create #f738893 Traced the linked choice, shaft proportions, hinge declaration and rest model reader. -->

The linked prop family fixes `linked` in `internal/stage-prop-geometry/createStageWeaponPropArchetype.ts#createStageWeaponPropArchetype`. After `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` admits height, the local `share` of `declareStageWeaponProp.ts#declareStageWeaponProp` uses `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` for shaft and handle sizes. In that directory `declareStageLinkedHead.ts#declareStageLinkedHead` specifies a connector from the shaft top to a sphere and a hinge carrying both. Its 180 degrees describe permitted travel only. The `AutoMovieArchetype.IConstruction` adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` delegates strut placement, hinge and end frames and mass properties to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`.
