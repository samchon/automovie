# packages/archetypes/src/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create #7c5d030 Opened the function, createStagePercussionRifleArchetype, declarePeriodGun, declarePercussionLock, the profile, requireStockArchetype and AutoMovieArchetype.compile. -->

A static side-hammer rifle prop for the camera, with an optional id and no size input.

Its factory, `packages/archetypes/src/internal/stage-prop-geometry/createStagePercussionRifleArchetype.ts#createStagePercussionRifleArchetype`, reads `STAGE_PERCUSSION_RIFLE_PROFILE` (data) and declares the shared body with `internal/firearm-geometry/declarePeriodGun.ts#declarePeriodGun` and the two ornamental lock pieces with `firearm-geometry/declarePercussionLock.ts#declarePercussionLock`. Both are declarations whose placements are sums of stored constants and the profile's own overall-minus-barrel position. Geometry, joint frames and mass properties are completed by `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler) through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`; `internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype` returns the `AutoMovieArchetype`.
