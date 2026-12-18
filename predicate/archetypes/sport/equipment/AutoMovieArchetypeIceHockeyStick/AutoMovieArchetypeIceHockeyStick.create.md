# packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.create #1ca455f Opened the function, createIceHockeyStickArchetype, drawStick, declareIceHockeyStick, the stick bands and units and the archetype compile path. -->

The function declares an ice hockey stick through the archetype family of sticks: a thin blade, a rectangular shaft standing on its heel, a `grip`, a `blade` contact and a mass. It returns `AutoMovieArchetype.IConstruction` and states no motion.

`packages/archetypes/src/internal/sport-implements/createIceHockeyStickArchetype.ts#createIceHockeyStickArchetype` is its single call. That producer draws length, blade height, reach, shaft section and mass through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) from the `iceHockey` bands, which are the family's data, on the request `packages/archetypes/src/internal/sport-implements/drawStick.ts#drawStick` states with every stick kind's bands.

`packages/archetypes/src/internal/sport-implements/declareIceHockeyStick.ts#declareIceHockeyStick` then builds the declaration. The shaft's height, which is also the grip's length, is what the drawn length leaves above the blade, so `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes it. Blade and shaft meet by face anchors, not coordinates.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` admits the declaration with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the constructor uses `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` to hand back what was compiled.

Part positions, face frames and mass distribution are the model compiler's results.
