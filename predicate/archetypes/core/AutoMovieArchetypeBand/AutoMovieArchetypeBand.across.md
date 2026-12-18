# packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across #5a0c90c Opened the function; its only call is Core's band operation. -->

A band spanning the read figures of several records. It returns `IAutoMovieModelBand`.

It calls `@automovie/core#AutoMovieCoreModelCompiler.band` with the rows, the dimension, the unit, the source, any stated end and the provisional mark. The model compiler takes the least and the greatest figure and refuses a stated end that leaves a figure out. Archetypes passes data only.
