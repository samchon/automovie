# packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

A band spanning the read figures of several records. It returns `IAutoMovieModelBand`.

It calls `@automovie/core#AutoMovieCoreModelCompiler.band` with the rows, the dimension, the unit, the source, any stated end and the provisional mark. The model compiler takes the least and the greatest figure and refuses a stated end that leaves a figure out. Archetypes passes data only.
