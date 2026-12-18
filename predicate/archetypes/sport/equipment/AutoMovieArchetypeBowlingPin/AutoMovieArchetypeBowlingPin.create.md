# packages/archetypes/src/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.create #98298f9 Opened create, createBowlingPin and declareBowlingPin. -->

This family function declares a ten-pin pin as a stack of turned tube sections with two red bands, a base socket, a belly socket and a mass.

`create` calls `packages/archetypes/src/internal/ball-equipment/createBowlingPin.ts#createBowlingPin`. The only figure drawn there, by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, is the mass. `packages/archetypes/src/internal/ball-equipment/declareBowlingPin.ts#declareBowlingPin` then declares the pin and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` compiles it.

The profile is a fixed regulation table in inches, converted to metres constant by constant, so no station depends on a draw, on the scene or on another part. The tube surfaces, their normals and the inertia are computed by the model compiler.
