# packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfTee.ts#AutoMovieArchetypeGolfTee.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfTee.ts#AutoMovieArchetypeGolfTee.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGolfTee.ts#AutoMovieArchetypeGolfTee.create #312fc3b Opened the function, createGolfTeeArchetype, declareGolfTee, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

The golf tee family declares the part of a planted tee that shows above the turf: a revolved wooden stem and cup, two undrawn struts that bear on the turf and under the ball, a `seat` surface and a wood density. It returns `AutoMovieArchetype.IConstruction<"seat", AutoMovieArchetypeGolfTee.Dimension>` and states no motion.

`create` only calls `packages/archetypes/src/internal/sport-implements/createGolfTeeArchetype.ts#createGolfTeeArchetype`. Followed to the end:

- `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand` record the provisional seat height range, subject data with its source.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws that height or admits the authored one.
- `packages/archetypes/src/internal/sport-implements/declareGolfTee.ts#declareGolfTee` builds the declaration. The stem, cup and lip radii are constants of the family. The neck, shoulder and rim heights follow the drawn height, and each is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The seat's width is twice a constant.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the returned object is prepared by `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The profile's surface of revolution, the strut ends and the mass from density are computed by the model compiler.
