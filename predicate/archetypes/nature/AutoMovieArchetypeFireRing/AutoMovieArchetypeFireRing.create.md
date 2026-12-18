# packages/archetypes/src/nature/AutoMovieArchetypeFireRing.ts#AutoMovieArchetypeFireRing.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeFireRing.ts#AutoMovieArchetypeFireRing.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeFireRing.ts#AutoMovieArchetypeFireRing.create #0ba9c36 Opened the function, createFireRingArchetype, declareFireRing, the band, unit and source data, the band builder and the archetype compile path. -->

`create` is an archetype family. It declares a campground fire ring: one steel tube of flat plates, its connection to the origin, the `rim` and `fire` sites, the mass and the material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/outdoor-structures/createFireRingArchetype.ts#createFireRingArchetype`, which follows one path:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) decides the dimensions from the family's data: `FIRE_RING_BANDS` and `FIRE_RING_UNITS`. The bands state read figures in inches and pounds, converted by the fixed factors of `AutoMovieArchetypeUnits`, through `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of`, which call `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand` to record each range.
- `packages/archetypes/src/internal/outdoor-structures/declareFireRing.ts#declareFireRing` builds the declaration. The plate's half-turn comes only from the fixed plate count of the drawing.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Inside the model compiler the calls go on as follows: `AutoMovieCoreModelCompiler.draw` is `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`; `AutoMovieCoreModelCompiler.compile` is `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`; `AutoMovieCoreCompiledModel.prepare` is `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`, whose reader's `pose` gives the rest pose; and `AutoMovieCoreModelCompiler.derive` is `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, which checks the dimensions a law reads with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and sums its terms with `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`.

`FIRE_RING_SEGMENTS` is the constant 16, a drawing choice no dimension enters. The declaration turns the tube's arc by 180 over that constant, so that the middle of a flat faces `+Z`, and closes it 360 degrees later; both are the same for every ring. The band's source text is `FIRE_RING_RING`.

The outer radius, the inner radius and the rim's inset follow from the drawn diameter and plate thickness. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` computes all three from the laws the declaration states. The tube's mesh, the placement, the mass properties and the site frames are computed by the model compiler.
