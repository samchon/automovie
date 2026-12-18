# packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashbasin.ts#AutoMovieArchetypeWashbasin.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashbasin.ts#AutoMovieArchetypeWashbasin.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashbasin.ts#AutoMovieArchetypeWashbasin.create #d72b6e4 Opened the function, createWashbasinArchetype with its declareWashbasin, drawSanitary, SANITARY_BANDS, SANITARY_TAP, TAP_BANDS, TAP_SPOUT, SANITARY_CONSTRUCTION_CHINA, SANITARY_CONSTRUCTION_CHROME and the archetype compile path. -->

`create` is an archetype family. It declares a pedestal washbasin with a single-lever mixer: basin, pedestal, tap body, spout and lever, the `tap` knob and the `lift` hinge riding it, the `rim`, `bowl` and `spout` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createWashbasinArchetype.ts#createWashbasinArchetype`, which calls:

- `packages/archetypes/src/internal/plumbing-fixtures/drawSanitary.ts#drawSanitary`, which holds data: the draw over the washbasin's bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- its local `declareWashbasin`, which builds the declaration. The deck place behind the bowl, the spout mouth's reach and height, the pedestal's radius and the pedestal's foot are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The lever's turn and lift and the fitting's own sizes are authored constants. The part places, joint frames and mass properties are computed by the model compiler.
