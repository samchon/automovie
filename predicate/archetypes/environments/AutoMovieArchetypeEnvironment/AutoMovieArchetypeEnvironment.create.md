# packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create #0000000 Opened the public file, composeEnvironment with its private helpers, declareRigidFrame and deriveArchetypeSeed. -->

`create` hands a recipe of environment modules to the environment compiler and returns its result, an `IAutoMovieResult` of `IAutoMovieEnvironment`. It lays out nothing itself.

It calls `packages/archetypes/src/internal/environment-declaration/composeEnvironment.ts#composeEnvironment`, which:

- refuses a scaled world frame through `packages/archetypes/src/internal/environment-declaration/declareRigidFrame.ts#declareRigidFrame`;
- gives each item's module a seed from `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed`, which reads the hash of `packages/core/src/random/AutoMovieCoreRandom.ts#AutoMovieCoreRandom.deriveSeed` as an integer, and collects what the module declares;
- copies each item's stated position and rotation with `placeItem`;
- compiles the entries with `AutoMovieCoreEnvironmentCompiler.prepare` (environment compiler) in `packages/core/src/environment/AutoMovieCoreEnvironmentCompiler.ts#AutoMovieCoreEnvironmentCompiler.prepare`;
- on findings, uses `findEntry` to match each finding's path to an entry and `followsRefusal` to drop the echoes of a refused item, then compiles the rest again.

The helpers only select and group entries by their names. Placement, order, geometry, support and clearances are computed by the environment compiler.
