# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.horse

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.horse

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.horse #618cd58 Opened the member, the PRODUCERS table, the horse producer, its three profiles and the equid declaration path. -->

For horses the table holds `AutoMovieArchetypeHorse.create` as it stands. That producer reaches `packages/archetypes/src/internal/equine-animation-data/createHorseArchetype.ts#createHorseArchetype`.

It takes `HORSE_PROFILE`, a data profile, and derives no number from it: `shapeEquineGaitedProfileArchetype.ts#shapeEquineGaitedProfileArchetype` only replaces names and the height band, and `shapeEquineIcelandicProfile.ts#shapeEquineIcelandicProfile` states the cohort's girth ratio as a law. `equine-equipment/createEquidArchetype.ts#createEquidArchetype` draws the breed's dimensions and declares body, tack and sites. All laws, including those `model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` builds for the equid declaration's places and sizes, go to `AutoMovieCoreModelCompiler.derive`, and the declaration to `AutoMovieCoreModelCompiler.compile`.
