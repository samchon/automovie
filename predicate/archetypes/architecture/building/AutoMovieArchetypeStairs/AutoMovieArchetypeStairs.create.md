# packages/archetypes/src/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create #bb46e2b Opened the function, createStairsArchetype, declareStairs, STAIRS_BANDS, STAIRS_OCCUPANCIES, STAIRS_LANDING, STAIRS_CLEARANCE, STAIRS_EXTENSION, deriveModelDimension and the archetype compile path. -->

`create` is an archetype family. It declares a straight flight: a repeated step, the top landing, the chosen handrails with their posts, the nosing, `landing` and rail sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-access/createStairsArchetype.ts#createStairsArchetype`, which states the default riser count and the occupancy and rail choices and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/building-access/declareStairs.ts#declareStairs`, which builds the declaration. The landing's bounded depth and height, the rail's radius, axis height, side offsets and run length, the step count and place, and the whole mass are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The step copies are declared as a repeat.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The rail's clearance and extension and the landing's limit are authored constants. The repeated parts, part places and mass properties are computed by the model compiler.
