# packages/archetypes/src/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.create #a43fa3a Opened create, createBallArchetype, and the spherical, oval and puck producers with their declarations. -->

The shared ball entry selects a family by the saved kind and returns that family's `IConstruction`. It declares nothing of its own.

It calls `packages/archetypes/src/internal/seeded-parameters/createBallArchetype.ts#createBallArchetype`, whose table maps every kind to one of `packages/archetypes/src/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create`, `packages/archetypes/src/sport/equipment/AutoMovieArchetypeOvalBall.ts#AutoMovieArchetypeOvalBall.create` or `packages/archetypes/src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create`. An unknown kind goes to `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, which returns a finding and computes no model.

The dispatch is a lookup. Each of the three producers draws with the model compiler, declares, and compiles with the model compiler; the figures that follow drawn ones in those declarations are `AutoMovieCoreModelCompiler.derive` laws.
