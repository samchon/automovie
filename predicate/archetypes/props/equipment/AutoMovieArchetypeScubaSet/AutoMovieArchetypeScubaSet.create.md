# packages/archetypes/src/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create #48f38f5 Opened the public method, createScubaSetArchetype, the scuba set bands and the archetype constructor. -->

This method is an Archetype family for a scuba set. It declares the cylinder, the buoyancy jacket, the first-stage sphere, the three connections that stack them, the back socket, the mouth regulator socket and steel mass, and returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. No motion is declared.

`internal/wearable-geometry/createScubaSetArchetype.ts#createScubaSetArchetype` writes those records from `SCUBA_SET_UNITS` and `SCUBA_SET_BANDS`, data recorded through `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The cylinder radius is half the drawn diameter, written as a law by `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` and evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler).

`AutoMovieCoreModelCompiler.draw` settles length, diameter and mass, and `AutoMovieCoreModelCompiler.derive`, a Model compiler operation, raises the regulator socket from half the cylinder length.

Assembly goes through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` into `AutoMovieCoreModelCompiler.compile`, which solves where jacket, cylinder and first stage sit. Constructing the set prepares a reader (`AutoMovieCoreCompiledModel.prepare`), evaluates the empty pose (`internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`) and gathers declared mass and sockets (`internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`).
