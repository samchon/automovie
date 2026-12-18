# packages/archetypes/src/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create #0ab502b Opened the method, the internal producer, the cohort data, the profile, fragment and declaration builders and the law helpers, to the end. -->

`AutoMovieArchetypeDog.create` is an archetype family producer. It forwards to `packages/archetypes/src/internal/quadruped-anatomy/createDogArchetype.ts#createDogArchetype`, which selects one Husky cohort's data and builds a model declaration for the Model compiler.

- `quadruped-anatomy/admitQuadrupedInputs.ts#admitQuadrupedInputs` compares the authored mass and collar sizes with their bounds and builds findings with `seeded-parameters/createArchetypeError.ts#createArchetypeError`; `seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction` wraps them, and `quadruped-anatomy/nameQuadrupedCollarWidth.ts#nameQuadrupedCollarWidth` names a refused collar width by its field.
- The neck's length is stated as laws for `AutoMovieCoreModelCompiler.derive`, `quadruped-anatomy/bandQuadrupedCollar.ts#bandQuadrupedCollar` declares the collar's band, and `AutoMovieCoreModelCompiler.draw` chooses and admits the cohort.
- `quadruped-anatomy/buildDogBody.ts#buildDogBody` holds the cohort's measures and states the body's proportions as laws. `AutoMovieCoreGeometry.ellipsePerimeterRamanujan1` gives the perimeter of the source rig's constant torso section.
- `quadruped-anatomy/declareDogEars.ts#declareDogEars` and `declareQuadrupedLead.ts#declareQuadrupedLead` build the ears, collar, lead and hand site.
- `quadruped-anatomy/declareQuadrupedAnimal.ts#declareQuadrupedAnimal`, `declareQuadrupedBody.ts#declareQuadrupedBody` with its local `reach`, `declareQuadrupedLimb.ts#declareQuadrupedLimb`, `declareQuadrupedHead.ts#declareQuadrupedHead`, `declareQuadrupedSkin.ts#declareQuadrupedSkin`, `declareQuadrupedJoints.ts#declareQuadrupedJoints`, `rangesQuadrupedJoints.ts#rangesQuadrupedJoints` with its local `included` and `range`, `declareQuadrupedEntity.ts#declareQuadrupedEntity` and `soleQuadrupedLimb.ts#soleQuadrupedLimb` build parts, connections, joints, ranges and contact points.
- `quadruped-anatomy/scaleQuadrupedMeasure.ts#scaleQuadrupedMeasure`, `ratioQuadrupedMeasure.ts#ratioQuadrupedMeasure`, `sumQuadrupedMeasures.ts#sumQuadrupedMeasures` and `model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` state each product, quotient and sum as a law that `AutoMovieCoreModelCompiler.derive` computes.
- `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile`, which resolves the anchors, casts, reaches and limb scales.
