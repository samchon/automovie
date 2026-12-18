# packages/archetypes/src/gym/AutoMovieArchetypeHeavyBag.ts#AutoMovieArchetypeHeavyBag.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeHeavyBag.ts#AutoMovieArchetypeHeavyBag.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeHeavyBag.ts#AutoMovieArchetypeHeavyBag.create #22200a7 Opened the function, createHeavyBagArchetype, declareHeavyBag, HEAVY_BAG_BANDS, HEAVY_BAG_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a hanging heavy bag: one cylinder below its hanging point, the `target` surface, the `hook` and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createHeavyBagArchetype.ts#createHeavyBagArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws height, diameter and mass from `HEAVY_BAG_BANDS` in the units of `HEAVY_BAG_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareHeavyBag.ts#declareHeavyBag`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the cylinder's radius from the drawn diameter; the target's width and depth are the diameter and height themselves.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the cylinder's placement under the hook, the mass properties and both site frames are computed by the model compiler.
