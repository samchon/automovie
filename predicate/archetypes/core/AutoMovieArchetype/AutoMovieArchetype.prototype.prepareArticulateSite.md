# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.prepareArticulateSite

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.prepareArticulateSite

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.prepareArticulateSite #ed69c0b Opened the method; it forwards to Core's reader. -->

It hands out a reader of one contact at absolute travels, typed `IAutoMovieArticulationSite`, or undefined.

The body is `this.#reader.site(this.#pose)`. The reader comes from `@automovie/core#AutoMovieCoreCompiledModel.prepare`, so the model compiler decides whether a single contact can be read alone and computes every value the returned reader gives. No other function is reached.
