# packages/archetypes/src/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.mass

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.mass

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.mass #926cdc1 Read massEquineArchetype, its law and the Jensen means it cites. -->

A shared base of the equids that states a mass property: the mass of an equid whose size was read without one.

`mass` returns what `packages/archetypes/src/internal/equine-body-placement/massEquineArchetype.ts#massEquineArchetype` returns. That helper holds one law, the warmbloods' mean mass in proportion to the girth squared and the withers height, with the means from `packages/archetypes/src/internal/quadruped-anatomy/HORSE_JENSEN_MEANS.ts`, and has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` evaluate it for the two measures. The law is the family's data; the arithmetic is the model compiler's.
