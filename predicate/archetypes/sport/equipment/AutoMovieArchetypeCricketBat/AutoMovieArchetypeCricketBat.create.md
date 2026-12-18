# packages/archetypes/src/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.create #4407ef0 Opened the function, createCricketBatArchetype, drawStick, declareCricketBat, STICK_BUILD_BANDS, STICK_BUILD_UNITS and the archetype compile path. -->

An archetype family: `create` states a cricket bat as a box blade and a strut handle, with a two-hand `grip`, a `blade` face and a composite mass, and returns `AutoMovieArchetype.IConstruction`. It states no swing or other motion.

The only call is `packages/archetypes/src/internal/sport-implements/createCricketBatArchetype.ts#createCricketBatArchetype`, which in turn calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) with the cricket bat row of `STICK_BUILD_BANDS`, the family's data, for length, blade length, width, depth and mass, on the request `packages/archetypes/src/internal/sport-implements/drawStick.ts#drawStick` states with every stick kind's bands as data.
- `packages/archetypes/src/internal/sport-implements/declareCricketBat.ts#declareCricketBat`. It builds the declaration and asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the handle's run, the drawn length less the drawn blade. The handle begins on the blade by anchor, and half the constant handle diameter is its radius.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, ending in `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The constructor it reaches calls `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The blade's seating, the handle's true end points, the contact frames and the inertia are computed by the model compiler.
