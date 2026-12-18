# packages/archetypes/src/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create #0bf4ad2 Opened the function, createGateArchetype, declareGate, GATE_BANDS, GATE_PASSAGES, GATE_ESTIMATES, GATE_WING_FOOT and the archetype compile path. -->

`create` is an archetype family of two kinds. It declares a turnstile with one cabinet and an arm, or a speed gate with two cabinets and wings, the `passage` aperture and `top` surface, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-openings/createGateArchetype.ts#createGateArchetype`, which states the kind and lane choices over `GATE_BANDS` and `GATE_PASSAGES` and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions and the lane.
- `packages/archetypes/src/internal/building-openings/declareGate.ts#declareGate`, which builds the declaration. The arm's radius, each wing's width and height and each cabinet's place beside the lane are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The wing's thickness and its lower edge are authored constants. The part places and mass properties are computed by the model compiler.
