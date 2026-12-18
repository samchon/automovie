# packages/archetypes/src/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create #3573889 Opened the function, createPullUpBarArchetype, declarePullUpBar, PULL_UP_BAR_BANDS, PULL_UP_BAR_UNITS, PULL_UP_BAR_UPRIGHT and the archetype compile path. -->

`create` is an archetype family. It declares a pull-up bar or horizontal bar: a level round bar, two uprights, the `bar` contact and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createPullUpBarArchetype.ts#createPullUpBarArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the kind's bands from `PULL_UP_BAR_BANDS` and draws height, length, diameter and mass in the units of `PULL_UP_BAR_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declarePullUpBar.ts#declarePullUpBar`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the bar's radius, its two ends and the places of the uprights just outside them.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes of the three struts, the mass properties and the bar's frame are computed by the model compiler.
