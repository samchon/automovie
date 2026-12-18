# packages/archetypes/src/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create #da2d3ff Opened create, createClimbingRope, declareClimbingRope and the archetype compile path. -->

This declares a hanging climbing rope: one strut under its anchor, the `line` bar a climber takes, and a fabric mass. It is an archetype family without motion and returns `IConstruction`.

`create` forwards to `packages/archetypes/src/internal/suspended-apparatus/createClimbingRope.ts#createClimbingRope`, which draws anchor height, length, thickness and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) and compiles `packages/archetypes/src/internal/suspended-apparatus/declareClimbingRope.ts#declareClimbingRope` through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the model compiler.

A rope longer than its anchor is high must end on the floor. The declaration no longer takes that minimum: the free end is a cast straight down from the anchor that the compiler stops at the rope's length or at the floor plane, whichever it reaches first, and the bar's length is declared as the distance between that end and the anchor, which the compiler measures. The rope's and the bar's radius, half the drawn thickness, is a law `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) reads.
