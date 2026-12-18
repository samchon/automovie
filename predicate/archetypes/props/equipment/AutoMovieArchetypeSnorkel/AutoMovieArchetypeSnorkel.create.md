# packages/archetypes/src/props/equipment/AutoMovieArchetypeSnorkel.ts#AutoMovieArchetypeSnorkel.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSnorkel.ts#AutoMovieArchetypeSnorkel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSnorkel.ts#AutoMovieArchetypeSnorkel.create #bad409f Opened the function, createSnorkelArchetype, its band and unit tables and AutoMovieArchetype.compile. -->

A snorkel family. It declares a barrel cylinder, a mouthpiece strut from the origin to the barrel's foot, the connection that stands the barrel there, `wear` and `top` sockets and a rubber mass. The return type is `AutoMovieArchetype.IConstruction`, and nothing in it moves.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createSnorkelArchetype.ts#createSnorkelArchetype`. The helper asks `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), with `SNORKEL_BANDS` and `SNORKEL_UNITS`, for the length and mass, and gives its declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler). It calls nothing else and contains no arithmetic: the drawn length is the cylinder's height, the radius and the foot's offset are constants, and both sockets are anchors.

Inside `compile`, a compiled snorkel is wrapped by the `AutoMovieArchetype` constructor. It takes its reader from `AutoMovieCoreCompiledModel.prepare` and the rest pose from that reader (model compiler), with `readArchetypeOperation` passing refusals on and `createArchetypeBody` duplicating the centre of mass and contact records without altering them.
