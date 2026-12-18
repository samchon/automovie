# packages/archetypes/src/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create

## @evidence ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create #6cb3b96 Opened the method, the internal producer, the cohort data, the profile, fragment and declaration builders and the law helpers, to the end. -->

`AutoMovieArchetypeDeer.create` is an archetype family producer. It forwards to `packages/archetypes/src/internal/quadruped-anatomy/createDeerArchetype.ts#createDeerArchetype`, which selects one Boso sika cohort's data and builds a model declaration for the Model compiler.

- `quadruped-anatomy/admitQuadrupedInputs.ts#admitQuadrupedInputs` compares the authored mass and lead sizes with their bounds; the producer also refuses a lead without a mass and antlers on the female reference. Findings come from `seeded-parameters/createArchetypeError.ts#createArchetypeError`, are wrapped by `seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`, and a refused collar width is named by `quadruped-anatomy/nameQuadrupedCollarWidth.ts#nameQuadrupedCollarWidth`.
- `quadruped-anatomy/bandQuadrupedCollar.ts#bandQuadrupedCollar` declares the collar's band and `AutoMovieCoreModelCompiler.draw` chooses and admits the cohort.
- `quadruped-anatomy/buildDeerBody.ts#buildDeerBody` and `buildQuadrupedBodyProfile.ts#buildQuadrupedBodyProfile` hold the cohort's measures and state them as proportions.
- `quadruped-anatomy/declareDeerAntlers.ts#declareDeerAntlers` builds the beams and tines from constant antler data, rooted by casts from the poll. `declareQuadrupedLead.ts#declareQuadrupedLead` builds the collar, lead and hand site.
- `quadruped-anatomy/declareQuadrupedAnimal.ts#declareQuadrupedAnimal`, `declareQuadrupedBody.ts#declareQuadrupedBody` with its local `reach`, `declareQuadrupedLimb.ts#declareQuadrupedLimb`, `declareQuadrupedHead.ts#declareQuadrupedHead`, `declareQuadrupedSkin.ts#declareQuadrupedSkin`, `declareQuadrupedJoints.ts#declareQuadrupedJoints`, `rangesQuadrupedJoints.ts#rangesQuadrupedJoints` with its local `included` and `range`, `declareQuadrupedEntity.ts#declareQuadrupedEntity` and `soleQuadrupedLimb.ts#soleQuadrupedLimb` build parts, connections, joints, ranges and contact points.
- `quadruped-anatomy/scaleQuadrupedMeasure.ts#scaleQuadrupedMeasure`, `ratioQuadrupedMeasure.ts#ratioQuadrupedMeasure`, `sumQuadrupedMeasures.ts#sumQuadrupedMeasures` and `model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` state each product, quotient and sum as a law that `AutoMovieCoreModelCompiler.derive` computes.
- `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile`, which resolves the anchors, casts and reaches.
