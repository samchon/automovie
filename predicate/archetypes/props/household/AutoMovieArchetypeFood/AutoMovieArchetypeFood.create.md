# packages/archetypes/src/props/household/AutoMovieArchetypeFood.ts#AutoMovieArchetypeFood.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFood.ts#AutoMovieArchetypeFood.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFood.ts#AutoMovieArchetypeFood.create #46d2675 Opened the public file, createFoodArchetype with drawFood, declareBread, declareApple, declareDrumstick and declareBite, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a loaf, an apple or a drumstick. It declares their parts, the loaf's `tear` slider, the holds and the `bite` place, mass and food material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#createFoodArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#drawFood`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#declareBread`, `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#declareApple` or `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#declareDrumstick`, by kind.
- `packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.ts#declareBite`, the `-X` end brought to the mouth.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states halves, radii and the knuckle's start as laws of `AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The knuckle, stalk and tear figures are estimate constants. The meshes, part places and mass properties are computed by the model compiler.
