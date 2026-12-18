# packages/archetypes/src/gym/AutoMovieArchetypeUnevenBars.ts#AutoMovieArchetypeUnevenBars.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeUnevenBars.ts#AutoMovieArchetypeUnevenBars.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeUnevenBars.ts#AutoMovieArchetypeUnevenBars.create #fb4c135 Opened create, createUnevenBarsArchetype and declareUnevenBars. -->

Declared here: a low and a high rail on four posts and two foot plates, with a grip bar on each rail. The function returns it compiled.

It only calls `packages/archetypes/src/internal/suspended-apparatus/createUnevenBarsArchetype.ts#createUnevenBarsArchetype`. That draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, declares with `packages/archetypes/src/internal/suspended-apparatus/declareUnevenBars.ts#declareUnevenBars` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Each rail's axis height, the half length and the centre distance that the diagonal implies are `AutoMovieCoreModelCompiler.derive` laws. How far apart the rails stand horizontally is not computed by the family: a cast from the low rail's height stops at that distance from the high rail, and the compiler solves it. Feet, posts and the model's origin follow from that solved point.
