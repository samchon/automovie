# packages/archetypes/src/props/equipment/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeInfant.ts#AutoMovieArchetypeInfant.create #093037a Opened the function, createInfantArchetype, its band and unit tables, the Core law evaluator, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

A swaddled infant carried as a prop: a bundle box, a head sphere with their mass shares, the `seat`, `nape`, `back`, `mouth` and `head` sites and a fabric mass. The result is `AutoMovieArchetype.IConstruction`; how it is carried is not declared.

`create` hands its arguments to `packages/archetypes/src/internal/handheld-accessories/createInfantArchetype.ts#createInfantArchetype`. The helper calls `AutoMovieCoreModelCompiler.draw` (model compiler) over `INFANT_BANDS` and `INFANT_UNITS`, then `AutoMovieCoreModelCompiler.derive` (model compiler) for the bundle's height under the head, the back site's height up that bundle and the mouth's place in shares of the head, and `AutoMovieArchetype.compile`, which runs `AutoMovieCoreModelCompiler.compile` (model compiler). The constructor adds Core's reader and rest pose (`AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation`) and a body copied by `createArchetypeBody`.

The head's radius, half its drawn diameter, is the same share of the head. Everything geometric and massive is computed by the compiler.
