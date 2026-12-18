# packages/archetypes/src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.profile

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.profile

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.profile #29c7554 Opened profileFoalArchetype and the horse tables it copies. -->

A profile builder of the foal family: names, three tack bands, the withers height as a figure, the girth ratio and the horse's body with grown bone fractions.

It calls `packages/archetypes/src/internal/equine-animation-data/profileFoalArchetype.ts#profileFoalArchetype`. The helper copies `HORSE_PROFILE`, `HORSE_BANDS`, `HORSE_BODY` and `FOAL_GIRTH_RATIO`. Each grown bone fraction is the horse's fraction from `HORSE_LENGTHS` times its growth over the withers growth, a law it declares once and has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` evaluate. The upper two bones of each limb are copied unchanged. The copied body's ears come from `packages/archetypes/src/internal/equine-animation-data/horseEquineEarProfiles.ts#horseEquineEarProfiles`, whose head count, means and ratios are laws that `derive` evaluates.
