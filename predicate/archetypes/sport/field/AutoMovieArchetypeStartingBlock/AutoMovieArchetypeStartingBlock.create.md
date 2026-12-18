# packages/archetypes/src/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.create #1792015 Opened create, createStartingBlockArchetype, declareStartingBlock and the setting bands. -->

The starting block family declares a centre rail, two tilted foot plates joined to its sides and a surface site on each plate, and returns the compiled block.

`create` passes its arguments to `packages/archetypes/src/internal/track-apparatus/createStartingBlockArchetype.ts#createStartingBlockArchetype`. That function has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` choose the maker's model and the three settings, calls `packages/archetypes/src/internal/track-apparatus/declareStartingBlock.ts#declareStartingBlock`, and compiles the result through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The rail's height, its length, both plates' stations and the plates' lean are sums that `AutoMovieCoreModelCompiler.derive` evaluates. Where each tilted plate has to sit so that its back edge meets the top of the rail is a cast, with a turn and a reach, that the compiler solves; the declaration holds no sine or cosine.
