# packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.lacrosse

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.lacrosse

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.lacrosse #9187599 Opened the member and followed the lacrosse entries of both tables. -->

A type member only: the lacrosse entry of `IProducers` fixes what the lacrosse producer accepts and returns. No statement in it runs.

Two objects implement it. The public `packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.PRODUCERS.lacrosse` is `packages/archetypes/src/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.create`. The internal `packages/archetypes/src/internal/sport-implements/STICK_PRODUCERS.ts#STICK_PRODUCERS.lacrosse` is `packages/archetypes/src/internal/sport-implements/createLacrosseCrosseArchetype.ts#createLacrosseCrosseArchetype`, which the public one reaches. The latter lets the model compiler draw on the request `drawStick` states and compile, and `declareLacrosseCrosse` states the rim, mesh and sites with every head-dependent figure left to `AutoMovieCoreModelCompiler.derive`.
