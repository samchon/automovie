# packages/archetypes/src/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre

The outer diameter of a metric tyre size, a dimension of the model that reads it.

It states the law "rim in inches, plus two sidewalls of width times aspect per hundred in millimetres" as two terms of `IAutoMovieModelLaw` and calls `@automovie/core#AutoMovieCoreModelCompiler.derive`, which evaluates it: model compiler. The only arithmetic in the source is the constant factor `2 * MILLIMETRE` of the second term.
