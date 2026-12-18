# packages/archetypes/src/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre #22f2483 Opened the law and the Core call that evaluates it. -->

The outer diameter of a metric tyre size, a dimension of the model that reads it.

It states the law "rim in inches, plus two sidewalls of width times aspect per hundred in millimetres" as two terms of `IAutoMovieModelLaw` and calls `@automovie/core#AutoMovieCoreModelCompiler.derive`, which evaluates it: model compiler. The only arithmetic in the source is the constant factor `2 * MILLIMETRE` of the second term.
