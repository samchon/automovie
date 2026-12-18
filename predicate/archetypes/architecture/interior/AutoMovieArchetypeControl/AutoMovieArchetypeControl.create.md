# packages/archetypes/src/architecture/interior/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.create #1384035 Opened the function, createControlArchetype, declareControl, the control's bands, units, levers, controlLeverRow, selector and rise, and the archetype compile path. -->

`create` is an archetype family. It declares a panel control: a ball lever's hub, arm and ball with its shaft joint and `knob` site, or a selector dial's head with its joint, and the mass and materials. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createControlArchetype.ts#createControlArchetype`, which states the choice of kind and lever and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the lever and the height from the control's bands.
- `packages/archetypes/src/internal/mounted-fixtures/declareControl.ts#declareControl`, which builds the declaration. A lever's radii and the arm's station along the bore are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) from the chosen lever's figures.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The figures themselves are data: `packages/archetypes/src/internal/mounted-fixtures/controlLeverRow.ts#controlLeverRow` records each sheet row in metres and kilograms by fixed unit factors, and the selector's figures and the arm's rise are read constants. The arm's end, the ball's place and the mass properties are computed by the model compiler.
