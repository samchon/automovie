# packages/archetypes/src/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.create #fc26a74 Opened the function, createFieldHockeyStickArchetype, drawStick, declareFieldHockeyStick, the stick bands and units and the archetype compile path. -->

As the archetype family of field hockey sticks, `create` declares the head box and its toe, the round heel and shaft, `grip` and `blade` contacts and a mass. It returns `AutoMovieArchetype.IConstruction`, motionless.

Its one call is `packages/archetypes/src/internal/sport-implements/createFieldHockeyStickArchetype.ts#createFieldHockeyStickArchetype`, and these are reached from it:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler): length, head height, shaft diameter and mass from the `fieldHockey` bands the family holds, on the request `packages/archetypes/src/internal/sport-implements/drawStick.ts#drawStick` states with every stick kind's bands as data.
- `packages/archetypes/src/internal/sport-implements/declareFieldHockeyStick.ts#declareFieldHockeyStick`, building the declaration. The half diameter, the toe's half head height and the grip's run above the head each come from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The head's setback behind the shaft line is a quarter of a constant toe.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, then `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), then the constructor with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Meshes, joining of shaft to heel, placements, frames and mass properties belong to the model compiler.
