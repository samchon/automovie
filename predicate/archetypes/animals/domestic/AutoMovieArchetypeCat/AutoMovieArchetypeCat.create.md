# packages/archetypes/src/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create #807af45 Opened the method, the internal producer, the profile and declaration builders and the law helpers, to the end. -->

`AutoMovieArchetypeCat.create` is an archetype family producer. It forwards to `packages/archetypes/src/internal/quadruped-anatomy/createCatArchetype.ts#createCatArchetype`, which holds the reference cat's height, girth and mass and builds a model declaration for the Model compiler.

- `quadruped-anatomy/admitQuadrupedInputs.ts#admitQuadrupedInputs` compares an authored mass with zero and builds findings with `seeded-parameters/createArchetypeError.ts#createArchetypeError`; `seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction` wraps them.
- `AutoMovieCoreModelCompiler.draw` admits the reference figures, and `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile`.
- `quadruped-anatomy/buildCatBody.ts#buildCatBody` and `buildQuadrupedBodyProfile.ts#buildQuadrupedBodyProfile` hold the cat's sourced measures and state them as proportions.
- `quadruped-anatomy/declareQuadrupedAnimal.ts#declareQuadrupedAnimal`, `declareQuadrupedBody.ts#declareQuadrupedBody` with its local `reach`, `declareQuadrupedLimb.ts#declareQuadrupedLimb`, `declareQuadrupedHead.ts#declareQuadrupedHead`, `declareQuadrupedSkin.ts#declareQuadrupedSkin`, `declareQuadrupedJoints.ts#declareQuadrupedJoints`, `rangesQuadrupedJoints.ts#rangesQuadrupedJoints` with its local `included` and `range`, `declareQuadrupedEntity.ts#declareQuadrupedEntity` and `soleQuadrupedLimb.ts#soleQuadrupedLimb` build parts, connections, joints, ranges and contact points.
- `quadruped-anatomy/scaleQuadrupedMeasure.ts#scaleQuadrupedMeasure`, `ratioQuadrupedMeasure.ts#ratioQuadrupedMeasure` and `sumQuadrupedMeasures.ts#sumQuadrupedMeasures` state each product, quotient and sum as a law that `AutoMovieCoreModelCompiler.derive` computes; the head's and the hindquarters' remaining laws call `derive` directly.

Places that depend on another part's size are stated as anchors, casts and reaches, which the Model compiler resolves.
