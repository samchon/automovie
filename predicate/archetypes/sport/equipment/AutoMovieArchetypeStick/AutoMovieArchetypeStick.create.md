# packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.create #90f8d41 Opened the function, createStickArchetype, STICK_PRODUCERS, the four producers and the refusal helpers to the end. -->

This function of the stick archetype family builds nothing of its own: it reads a saved recipe's `kind` and hands the recipe to that stick's producer. It states no motion.

It calls `packages/archetypes/src/internal/sport-implements/createStickArchetype.ts#createStickArchetype`, which has two outcomes.

A kind that `STICK_PRODUCERS` does not own is refused by `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`. It builds a finding with `packages/archetypes/src/internal/seeded-parameters/createArchetypeError.ts#createArchetypeError` (which words the alternatives through `packages/archetypes/src/internal/seeded-parameters/describeArchetypeFeasibility.ts#describeArchetypeFeasibility`) and wraps it with `packages/archetypes/src/internal/seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`. These only copy the input and the list of keys into a result.

A known kind selects one of `createIceHockeyStickArchetype`, `createFieldHockeyStickArchetype`, `createLacrosseCrosseArchetype` or `createCricketBatArchetype` under `packages/archetypes/src/internal/sport-implements/`. Each draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, builds its own declaration, derives what follows from drawn figures with `AutoMovieCoreModelCompiler.derive` and compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, all computation being the model compiler's.
