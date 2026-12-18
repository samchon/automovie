# packages/archetypes/src/sport/equipment/AutoMovieArchetypeShot.ts#AutoMovieArchetypeShot.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeShot.ts#AutoMovieArchetypeShot.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeShot.ts#AutoMovieArchetypeShot.create #352a929 Opened the function, createShotArchetype, declareShot, SHOT_BANDS, SHOT_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a competition shot: one iron sphere resting on the floor, a `grip` site at its centre and its mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/sport-implements/createShotArchetype.ts#createShotArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks the category and draws diameter and mass from the family's bands in `SHOT_BANDS`, in the units of `SHOT_UNITS`.
- `packages/archetypes/src/internal/sport-implements/declareShot.ts#declareShot`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the sphere's radius from the drawn diameter. The grip's aperture is the diameter itself. The connection rests the sphere on its lowest point.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the sphere's placement on the floor, the mass properties and the site frame are computed by the model compiler.
