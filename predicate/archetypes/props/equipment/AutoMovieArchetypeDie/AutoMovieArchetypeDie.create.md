# packages/archetypes/src/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create #7e54cd0 Opened the function, createDieArchetype, DIE, declareTabletopSites, readArchetypeOperation and AutoMovieArchetype.compile. -->

A fixed die family: one cube resting on its lower face, a fingertip pinch and two stacking sockets, and a plastic mass. It returns the compiled `AutoMovieArchetype` itself and declares no motion.

It forwards to `packages/archetypes/src/internal/handheld-accessories/createDieArchetype.ts#createDieArchetype`. That function reads the side and mass held in `handheld-accessories/DIE.ts#DIE`, takes its sites from `handheld-accessories/declareTabletopSites.ts#declareTabletopSites` (site data built from the part's name and the side), passes the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, and so to `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler), and unwraps the admission with `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, which only throws a refusal. No step performs arithmetic: the side is each box edge and the grip aperture as written. The cube, its anchors and its mass properties are computed by the model compiler.

Between those two, the archetype constructor obtains the die's reader from `AutoMovieCoreCompiledModel.prepare`, asks it for the unposed cube (model compiler) and copies the body entries through `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
