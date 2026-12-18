# packages/archetypes/src/gym/AutoMovieArchetypeStilt.ts#AutoMovieArchetypeStilt.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeStilt.ts#AutoMovieArchetypeStilt.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeStilt.ts#AutoMovieArchetypeStilt.create #58eb1cf Opened create, createStilt and declareStilt. -->

The stilt family declares a pole on its tip, a foot platform on top, the sole surface, the tip surface and a wooden mass.

`create` calls `packages/archetypes/src/internal/balance-apparatus/createStilt.ts#createStilt`, which asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` for height, platform length and mass, hands them to `packages/archetypes/src/internal/balance-apparatus/declareStilt.ts#declareStilt`, and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

No figure is combined with another. The drawn height places the platform's top and the pole is declared from the floor to the platform's underside, so its length is found by the compiler. The tip surface is twice a constant radius.
