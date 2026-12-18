# packages/archetypes/src/props/tool/AutoMovieArchetypeStageHammerProp.ts#AutoMovieArchetypeStageHammerProp.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeStageHammerProp.ts#AutoMovieArchetypeStageHammerProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeStageHammerProp.ts#AutoMovieArchetypeStageHammerProp.create #14238bf Opened create, createStageHammerPropArchetype, createStageWeaponPropArchetype, declareStageWeaponProp, declareStageHammerHead and the archetype compile path. -->

`create` declares a padded offset stage hammer. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/stage-prop-geometry/createStageHammerPropArchetype.ts#createStageHammerPropArchetype`, which fixes the kind. Followed to the end:

- `createStageWeaponPropArchetype` states the height band, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) admits the height.
- `declareStageWeaponProp` states the shaft and grip, and `declareStageHammerHead` the block and its striking face. Every share of the height, with its cap, goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`, the grip's aperture included.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
