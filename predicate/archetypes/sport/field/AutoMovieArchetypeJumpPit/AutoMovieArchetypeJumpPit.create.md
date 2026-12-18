# packages/archetypes/src/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.create #a5a544e Opened create, createJumpPitArchetype and declareJumpPit. -->

The long jump pit is a family of two boxes, a take-off board and a bed of sand, with a surface site on each. The function returns that construction.

It delegates to `packages/archetypes/src/internal/track-apparatus/createJumpPitArchetype.ts#createJumpPitArchetype`, which asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` for the six figures, passes them to `packages/archetypes/src/internal/track-apparatus/declareJumpPit.ts#declareJumpPit` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The sand's length is the one figure that depends on two drawn ones, the reach less the gap, and `AutoMovieCoreModelCompiler.derive` evaluates it. Both boxes are placed by naming the face that meets the take-off line or the runway level, which the compiler resolves.
