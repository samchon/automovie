# packages/archetypes/src/architecture/structure/AutoMovieArchetypeFireHydrant.ts#AutoMovieArchetypeFireHydrant.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeFireHydrant.ts#AutoMovieArchetypeFireHydrant.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeFireHydrant.ts#AutoMovieArchetypeFireHydrant.create #9b30032 Opened the function, createFireHydrantArchetype, drawStreetFixture, declareFireHydrant and the archetype compile path. -->

`create` is an archetype family. It declares a fire hydrant: a barrel, an operating nut with its knob joint, a pumper nozzle and two hose nozzles as struts, three socket sites, the mass and materials. It moves nothing and returns `AutoMovieArchetype.IConstruction`.

`packages/archetypes/src/internal/street-fixtures/createFireHydrantArchetype.ts#createFireHydrantArchetype` names the kind and makes three calls:

- `packages/archetypes/src/internal/street-fixtures/drawStreetFixture.ts#drawStreetFixture` passes the family's bands and units to `AutoMovieCoreModelCompiler.draw`, which belongs to the model compiler and decides the height, barrel diameter, nozzle height, both reaches and mass.
- `packages/archetypes/src/internal/street-fixtures/declareFireHydrant.ts#declareFireHydrant` builds the declaration. The nozzle bores and the nut come from the fixed data `FIRE_HYDRANT_BORES`; the two hose nozzles take the drawn reach toward `+X` and, through a law of factor -1, toward `-X`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler), then reads the rest pose through `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.

The bands `drawStreetFixture` passes are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. After compiling, the archetype calls `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (model compiler), `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`, which read and copy the compiled result. The radii of the nut and the three nozzles are half their fixed bore figures, the same for every hydrant.

Past the public compiler calls: drawing is `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`; compiling is `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`; the reader and its rest `pose` are `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`; and each law goes to `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, then `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`. The hydrant's figures are read at `STREET_FIXTURE_DARLING` and `STREET_FIXTURE_MUELLER`.

The barrel's radius, its height under the nut and the left-to-right mirror of the hose reach follow from drawn dimensions, and `AutoMovieCoreModelCompiler.derive` computes all three from the declared laws. The strut lengths and frames, meshes, placement and mass properties are computed by the model compiler.
