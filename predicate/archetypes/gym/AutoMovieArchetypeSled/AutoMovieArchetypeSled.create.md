# packages/archetypes/src/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.create #f2cffca Opened the function, createSledArchetype, declareSled, SLED_BANDS, SLED_MODELS, SLED_UNITS, SLED_BASE, SLED_POLE, SLED_HAND and the archetype compile path. -->

`create` is an archetype family. It declares a push sled: a weighted base, two upright poles, the two handle contacts, the loading `deck` and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createSledArchetype.ts#createSledArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks one sled's figures from `SLED_MODELS` and draws the pole spacing from `SLED_BANDS`, in the units of `SLED_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareSled.ts#declareSled`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for each pole's place across the base, half the spacing to either side. The pole's radius is half the constant `SLED_POLE`, and the handles lie the constant `SLED_HAND` below the pole tops.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The poles' placement on the base, the meshes, the mass properties and the site frames are computed by the model compiler.
