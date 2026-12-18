# packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.create #99dc8da Opened the function, createGolfClubArchetype, declareGolfClub, GOLF_CLUB_BANDS, GOLF_CLUB_GRIP, GOLF_CLUB_UNITS, GOLF_CLUB_KINDS, GOLF_CLUB_HEAD_HEIGHT, GOLF_CLUB_SHAFT, GOLF_CLUB_GRIP_LENGTH, AutoMovieArchetypeBand, AutoMovieArchetypeUnits, createArchetypeBand and the archetype compile path. -->

A golf club is declared as a head box on its sole, a shaft strut from the head's heel, a grip strut above it, contact sites for the hands, face and head, and its mass. The function states no motion and returns `AutoMovieArchetype.IConstruction` over the club's affordance and dimension ids.

`create` only calls `packages/archetypes/src/internal/sport-implements/createGolfClubArchetype.ts#createGolfClubArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the kind and draws each dimension from `GOLF_CLUB_BANDS` in `GOLF_CLUB_UNITS`. The bands are family data written through `AutoMovieArchetypeBand` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`; their inch figures multiply constants only.
- `packages/archetypes/src/internal/sport-implements/declareGolfClub.ts#declareGolfClub` builds the declaration. The head's height by kind, the shaft's diameter and the grip's length are family constants. The shaft's top, the drawn length less the grip, and the grip's radius are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The shaft's radius and the single hand sites halve constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The returned object comes from `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The head's heel corner, the share positions along the grip, the frames facing the hands and the mass properties are all placed by the model compiler.
