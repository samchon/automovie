# packages/archetypes/src/architecture/structure/AutoMovieArchetypeRamp.ts#AutoMovieArchetypeRamp.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRamp.ts#AutoMovieArchetypeRamp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRamp.ts#AutoMovieArchetypeRamp.create #2e385ed Opened the function, createRampArchetype, declareRamp, RAMP_BANDS, RAMP_LANDING and the archetype compile path. -->

`create` is an archetype family. It declares a straight ramp: the inclined slab, the block under its upper half, the landing, the `slope` surface, `top` ledge and `landing` surface, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-access/createRampArchetype.ts#createRampArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the slope, rise, width and mass.
- `packages/archetypes/src/internal/building-access/declareRamp.ts#declareRamp`, which builds the declaration. The horizontal run, the incline's length, the slab's toe, the support's height and depth, the incline's facing and the `slope` site's place are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The slab's thickness and the landing's depth are authored constants. The plate mesh, part places and mass properties are computed by the model compiler.
