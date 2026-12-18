# packages/archetypes/src/architecture/structure/AutoMovieArchetypeLoadingTower.ts#AutoMovieArchetypeLoadingTower.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLoadingTower.ts#AutoMovieArchetypeLoadingTower.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLoadingTower.ts#AutoMovieArchetypeLoadingTower.create #049becc Opened the function, createLoadingTowerArchetype, declareLoadingTower, LOADING_TOWER_BANDS and the archetype compile path. -->

`create` is an archetype family. It declares a timber loading tower: floors, panels, the doorway and gangway, fixed wheel faces, the `boarding`, `platform` and `gangway` surfaces and the `door` aperture, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createLoadingTowerArchetype.ts#createLoadingTowerArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/mounted-fixtures/declareLoadingTower.ts#declareLoadingTower`, which builds the declaration. The doorway's and jambs' widths, the front panel's height, the inside width, the lintel's height and the places along the width and depth, the wheels' axles among them, are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The timber thickness, boarding height, door height and wheel sizes are authored constants. The part places and mass properties are computed by the model compiler.
