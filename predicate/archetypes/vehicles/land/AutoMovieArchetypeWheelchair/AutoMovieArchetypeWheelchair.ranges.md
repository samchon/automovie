# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges #8c4c8a2 Opened the declaration, rangesWheelchairRecipe and the metre band constructor. -->

The reader returns the bands one sheet row states inside itself. It forwards to `packages/archetypes/src/internal/wheeled-carriages/rangesWheelchairRecipe.ts#rangesWheelchairRecipe`, which finds the row by the series and caster in the model name, converts its footrest distances from millimetres with the shared unit, and adds a length band only when the row gives two different lengths. Each band is built by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and names the sheet and model as its source. Nothing else is computed.
