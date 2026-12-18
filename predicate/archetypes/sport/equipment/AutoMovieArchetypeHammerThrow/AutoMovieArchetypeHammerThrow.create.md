# packages/archetypes/src/sport/equipment/AutoMovieArchetypeHammerThrow.ts#AutoMovieArchetypeHammerThrow.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeHammerThrow.ts#AutoMovieArchetypeHammerThrow.create

`create` is the archetype family of the throwing hammer: a metal head, an upright wire, a two-hand handle, `handle` and `head` sites and a mass, returned as `AutoMovieArchetype.IConstruction` with no motion.

It forwards to `packages/archetypes/src/internal/sport-implements/createHammerThrowArchetype.ts#createHammerThrowArchetype`, whose calls are:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler): category, then length, diameter and mass from `HAMMER_THROW_BANDS` in `HAMMER_THROW_UNITS`.
- `packages/archetypes/src/internal/sport-implements/declareHammerThrow.ts#declareHammerThrow`, which builds the declaration. The handle stands half its own thickness beyond the drawn length, so `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes that height from a stated law, and the head's radius from the drawn diameter. The other halves divide the family's constant wire, handle and handle width. The wire starts on the head by anchor.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` and constructs the archetype through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The strut geometry, their lengths, the placements and the inertia come from the model compiler.
