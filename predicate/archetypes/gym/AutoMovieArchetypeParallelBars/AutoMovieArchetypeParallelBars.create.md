# packages/archetypes/src/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.create #390f0c1 Opened create, createParallelBarsArchetype and declareParallelBars. -->

This family covers competition parallel bars and the gym dip station: two level rails, four uprights, a bar site on each rail and a mass. It returns the compiled construction.

`create` returns `packages/archetypes/src/internal/suspended-apparatus/createParallelBarsArchetype.ts#createParallelBarsArchetype`. It draws through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` from the bands of the chosen kind, declares with `packages/archetypes/src/internal/suspended-apparatus/declareParallelBars.ts#declareParallelBars` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The rails' stations either side, their ends, the uprights' stations along them, the rails' radius and the drop to each rail's underside are shares of one drawn figure apiece, and every one goes through `AutoMovieCoreModelCompiler.derive`. An upright runs from the floor to its rail, so the compiler finds its length.
