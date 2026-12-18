# packages/archetypes/src/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create #cc95ce0 Opened the function, createSquashCourtArchetype, declareSquashCourt and the archetype compile path. -->

`create` declares the singles squash court of its archetype family: four walls, the tin, the `front`, `back`, `tin` and `t` sockets and a nominal mass, returned as `AutoMovieArchetype.IConstruction`. No rally or other motion is stated.

It hands off to `packages/archetypes/src/internal/sport-implements/createSquashCourtArchetype.ts#createSquashCourtArchetype`. There is nothing to draw but the recipe itself, which `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) records.

`packages/archetypes/src/internal/sport-implements/declareSquashCourt.ts#declareSquashCourt` builds the declaration out of the federation's constants and the wall thickness. The side walls are declared as an outline to be extruded, so the compiler makes the sloped solid; the wall positions and the short line's place are constant arithmetic on the court's own fixed sizes.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` runs `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); construction then uses `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
