# packages/archetypes/src/architecture/index.ts#AutoMovieArchetypeJerseyBarrier.create

## @evidence ../../../../../packages/archetypes/src/architecture/index.ts#AutoMovieArchetypeJerseyBarrier.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/index.ts#AutoMovieArchetypeJerseyBarrier.create #56e9285 Opened the public file, createJerseyBarrierArchetype, declareJerseyBarrier, the lower-face constant and the archetype compile path. -->

`create` is an archetype of a concrete road barrier. It declares the curb, the sloped lower faces and the upper faces as convex blocks, the `top` surface, the `edge` ledge, mass per metre and concrete. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/street-fixtures/createJerseyBarrierArchetype.ts#createJerseyBarrierArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values within the barrier's bands and draws the rest.
- `packages/archetypes/src/internal/street-fixtures/declareJerseyBarrier.ts#declareJerseyBarrier`. The lower face's edges are rays cast from the curb's edges at the recorded face angle to the face's height, and each half top depth is a law of `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The turns handed to those rays are arithmetic on the angle constant only.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The ray intersections, convex hulls, mass and inertia are computed by the model compiler. The statement claims no computation in the path; it says nothing about how closely the three blocks follow the source section.
