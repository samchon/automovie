# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageMaceProp.ts#AutoMovieArchetypeStageMaceProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageMaceProp.ts#AutoMovieArchetypeStageMaceProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageMaceProp.ts#AutoMovieArchetypeStageMaceProp.create #24ab7f2 Followed the mace selector through the shaft and sphere declarations and model reader. -->

The mace family selects `mace` for `internal/stage-prop-geometry/createStageWeaponPropArchetype.ts#createStageWeaponPropArchetype`. The model compiler checks height with `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` and evaluates shaft and grip proportions with `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` through `declareStageWeaponProp.ts#declareStageWeaponProp` and its local `share`. The sibling `declareStageMaceHead.ts#declareStageMaceHead` declares a sphere sized from the display height, a top connection and two surface sites. The compiler builds the shaft and sphere and resolves their sites and mass in `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`, called by `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` for the family’s `AutoMovieArchetype.IConstruction`.
