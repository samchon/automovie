# packages/archetypes/src/sport/field/AutoMovieArchetypeCricketWicket.ts#AutoMovieArchetypeCricketWicket.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeCricketWicket.ts#AutoMovieArchetypeCricketWicket.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeCricketWicket.ts#AutoMovieArchetypeCricketWicket.create #992f0cf Opened the function, createCricketWicketArchetype, declareCricketWicket, the diameter band and the archetype compile path. -->

`create` belongs to an archetype family and declares a wicket: three stumps, two bails with their spigots, a socket site on each and a provisional assembly mass. The result is `AutoMovieArchetype.IConstruction`; nothing moves.

It calls `packages/archetypes/src/internal/sport-implements/createCricketWicketArchetype.ts#createCricketWicketArchetype`. The one free dimension, the stump diameter, is drawn by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) from a band the producer states with `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which records it through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

`packages/archetypes/src/internal/sport-implements/declareCricketWicket.ts#declareCricketWicket` builds the declaration. The outer stumps' places follow from the fixed overall width and the drawn diameter, so `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes them. A bail's ends are anchors spread midway between two stump tops, offset by constants of the law; `derive` also gives the stump radius.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes this to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which resolves the anchors and computes the meshes, placement, mass properties and sites. The returned archetype reads that through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
