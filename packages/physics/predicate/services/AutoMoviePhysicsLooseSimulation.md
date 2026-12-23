# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.simulate

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. Parts are points and links with numbers.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the source of the steps, of the touches between points and solids and of the coming to rest.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsLooseSimulation.test.ts` hangs a cord on a frame that stands and on one that is carried, cuts a hanging sheet from side to side and drops a cube on a plate. Expected are the length of the cord, its lag behind the frame, the fall of the lower half of the sheet with its new triangles, and the height of the resting cube. The tests cannot pass before the body exists.

- satisfied: false
