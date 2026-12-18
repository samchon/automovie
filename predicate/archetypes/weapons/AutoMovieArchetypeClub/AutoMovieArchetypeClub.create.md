# packages/archetypes/src/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create #241b6f6 Opened the function, createClubArchetype, both producers and declarations and AutoMovieArchetype.compile. -->

A two-kind replay entry for club props. It returns the chosen producer's `AutoMovieArchetype.IConstruction` and adds no geometry of its own.

The method forwards to `packages/archetypes/src/internal/seeded-parameters/createClubArchetype.ts#createClubArchetype`, which sends `bat` to `internal/stage-prop-geometry/createBaseballBatArchetype.ts#createBaseballBatArchetype` and `baton` to `createPracticeBatonArchetype` beside it, and refuses other kinds with `refuseArchetypeVariant` (error data).

Both draw with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), offering both kinds' bands from `CLUB_BUILD_OPTIONS` (data) so a foreign size is refused. `declarePracticeBaton` states a single cylinder; `declareBaseballBat` evaluates the taper stations through `AutoMovieCoreModelCompiler.derive` (model compiler), and both get their half diameters from the law `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes for that operation. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler) build the models.
