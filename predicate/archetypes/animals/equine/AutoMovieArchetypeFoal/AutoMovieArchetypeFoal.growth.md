# packages/archetypes/src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.growth

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.growth

Family data read at an age: the withers, distal limb and trunk fractions of mature size.

The function calls `packages/archetypes/src/internal/equine-animation-data/growthFoalArchetype.ts#growthFoalArchetype`. It states one law, a straight line from birth to weaning times a share, and hands it the age, the authored end values `FOAL_GROWTH_HEIGHT`, `FOAL_GROWTH_DISTAL` or `FOAL_GROWTH_TRUNK` and the weaning age; for each fraction it calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` to evaluate the line at the age. No value that depends on the age is computed outside that call.
