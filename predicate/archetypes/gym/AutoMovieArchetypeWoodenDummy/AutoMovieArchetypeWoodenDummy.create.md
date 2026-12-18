# packages/archetypes/src/gym/AutoMovieArchetypeWoodenDummy.ts#AutoMovieArchetypeWoodenDummy.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeWoodenDummy.ts#AutoMovieArchetypeWoodenDummy.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeWoodenDummy.ts#AutoMovieArchetypeWoodenDummy.create #38075fa Opened the function, createWoodenDummyArchetype, declareWoodenDummy, WOODEN_DUMMY_BANDS, WOODEN_DUMMY_UNITS, WOODEN_DUMMY_UPPER_TO_MIDDLE, WOODEN_DUMMY_MIDDLE_TO_LEG and the archetype compile path. -->

`create` is an archetype family. It declares a wing chun wooden dummy: the trunk, three arms, a bent leg, the five strike surfaces and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createWoodenDummyArchetype.ts#createWoodenDummyArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws height, diameter, arm, leg, shoulder and mass from `WOODEN_DUMMY_BANDS` in the units of `WOODEN_DUMMY_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareWoodenDummy.ts#declareWoodenDummy`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for every height and reach that follows from the drawn figures: the middle arm and the leg below the shoulder, the arms' and foot's reach past the trunk's face, the trunk's radius, the leg's bend and the strike surfaces' places. The arm radius, the thigh and the sizes of the arm and leg surfaces come from constants alone.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The leg's rim meeting the floor, the meshes, the mass properties and the site frames are computed by the model compiler.
