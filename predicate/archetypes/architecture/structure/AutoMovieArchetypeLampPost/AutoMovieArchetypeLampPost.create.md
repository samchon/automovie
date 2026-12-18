# packages/archetypes/src/architecture/structure/AutoMovieArchetypeLampPost.ts#AutoMovieArchetypeLampPost.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLampPost.ts#AutoMovieArchetypeLampPost.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLampPost.ts#AutoMovieArchetypeLampPost.create #8dfad4f Opened the function, createLampPostArchetype, drawStreetFixture, declareLampPost and the archetype compile path. -->

`create` is an archetype family for a street lamp post. It declares three stacked cylinders (base, shaft and luminaire), how each stands on the one below, a `post` grip on the shaft, the mass and materials. It carries no light behaviour and no motion, and returns `AutoMovieArchetype.IConstruction`.

The path is `packages/archetypes/src/internal/street-fixtures/createLampPostArchetype.ts#createLampPostArchetype`:

1. `packages/archetypes/src/internal/street-fixtures/drawStreetFixture.ts#drawStreetFixture` gives the `lampPost` bands to `AutoMovieCoreModelCompiler.draw` of the model compiler.
2. `packages/archetypes/src/internal/street-fixtures/declareLampPost.ts#declareLampPost` turns the drawn dimensions into the declaration.
3. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends it to `AutoMovieCoreModelCompiler.compile` and wraps the result with `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.

The helpers under those three steps, to the end: the lamp post's bands are recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`, all data. The compiled model is read by `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (model compiler), `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`declareLampPost`'s local `radius` computes nothing itself: it names one law, half of the width it is given, and hands it to `derive`. In the model compiler, `derive` is `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension` over `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`; `draw` is `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`; `compile` is `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`; `prepare` and the `pose` it serves are `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`. The sizes are read at `STREET_FIXTURE_WAVE` and `STREET_FIXTURE_STERNBERG`.

Four lengths follow from the drawn dimensions: the shaft's height above the base and the three radii. The model compiler computes each through `AutoMovieCoreModelCompiler.derive`, from laws the declaration states. It also places the cylinders on each other and computes meshes, site frames and mass properties.
