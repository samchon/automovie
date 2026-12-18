# packages/archetypes/src/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.create #70608b2 Opened the function, createLacrosseCrosseArchetype, drawStick, declareLacrosseCrosse, the stick bands and units and the archetype compile path. -->

The lacrosse crosse's archetype family: shaft, oval rim, six mesh cords, `pocket`, `scoop`, `grip` and `blade` sites and a mass, as `AutoMovieArchetype.IConstruction` with no motion in it.

`create` calls `packages/archetypes/src/internal/sport-implements/createLacrosseCrosseArchetype.ts#createLacrosseCrosseArchetype`. The draw of length, head length, head width, shaft diameter and mass from the `lacrosse` bands is `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), on the request `packages/archetypes/src/internal/sport-implements/drawStick.ts#drawStick` states with every stick kind's bands as data.

The declaration comes from `packages/archetypes/src/internal/sport-implements/declareLacrosseCrosse.ts#declareLacrosseCrosse`. Each figure that follows the drawn head, width or length, namely the rim's centre and radii, the head's middle, the pocket's height, the handle's run and the shaft's radius, is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The other figures are the family's constants. The rim is declared as an elliptical path run for the compiler to sample, and each cord starts on a rim segment by anchor.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the archetype built from the result uses `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Rim sampling, the parts it yields, strut lengths, frames and inertia are model compiler results.
