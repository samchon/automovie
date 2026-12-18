# packages/archetypes/src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

## @evidence ../../../../../packages/archetypes/src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create #d5f9c04 Opened create, createPuckArchetype, drawBall, declarePuck and declareBallSites. -->

The puck family declares one flat cylinder on the ice, its grip, top and striking rim, and its rubber mass and sliding resistance.

`create` returns what `packages/archetypes/src/internal/ball-equipment/createPuckArchetype.ts#createPuckArchetype` returns. That draws diameter, thickness and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` from the request `packages/archetypes/src/internal/ball-equipment/drawBall.ts#drawBall` states, which lists every kind's bands as data so that another kind's dimension is refused, declares with `packages/archetypes/src/internal/ball-equipment/declarePuck.ts#declarePuck` and `packages/archetypes/src/internal/ball-equipment/declareBallSites.ts#declareBallSites`, and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Drawn figures pass straight into the cylinder, the sites and the physics. `AutoMovieCoreModelCompiler.derive` gives the cylinder's radius, the rolling figure is a read constant, and the rim's frame and the inertia are left to the model compiler.
