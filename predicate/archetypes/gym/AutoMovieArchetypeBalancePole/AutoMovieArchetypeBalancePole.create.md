# packages/archetypes/src/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.create #fbd41b5 Opened create, createBalancePole and declareBalancePole. -->

This declares a wire walker's pole, one rod along X with a handle site for each hand and a mass, and returns it compiled.

The function body passes through to `packages/archetypes/src/internal/balance-apparatus/createBalancePole.ts#createBalancePole`. There `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` picks length, thickness, grip spacing and mass, `packages/archetypes/src/internal/balance-apparatus/declareBalancePole.ts#declareBalancePole` writes the declaration and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` builds it.

The rod's ends, its radius and the two hand stations are halves of drawn figures, each taken by `AutoMovieCoreModelCompiler.derive`. The handle frames and mass properties are the compiler's.
