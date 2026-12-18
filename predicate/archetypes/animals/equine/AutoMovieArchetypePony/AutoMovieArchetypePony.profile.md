# packages/archetypes/src/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.profile

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.profile

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.profile #8ba3fc7 Opened profilePonyRecipe and lengthsEquineIndices with its law. -->

A shared-base datum builder: it returns an equid profile (name per tack, bands, bone bands, the breed figures passed in and the body), with no motion and no model built.

It forwards to `packages/archetypes/src/internal/quadruped-anatomy/profilePonyRecipe.ts#profilePonyRecipe`, which spreads `HORSE_BODY` and replaces its lengths with `lengthsEquineIndices` of the small pony indices. That helper's only calculation, one over each withers index, is stated as a law and evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`; the other slots copy the minimum of a provisional band. The spread body's ears come from `packages/archetypes/src/internal/equine-animation-data/horseEquineEarProfiles.ts#horseEquineEarProfiles`, whose head count, means and ratios are laws that `derive` evaluates.
