# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat #167b9ed Opened the function, seatSwingArchetype, declareSwingSeat, requireStockArchetype and the archetype compile path. -->

`seat` builds the hanging seat of one swing as a separate rigid model, from the swing's own dimensions: the seat, two chain links, the `seat` offer and the two chain handles, mass and material. It states no motion and returns an `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/mounted-fixtures/seatSwingArchetype.ts#seatSwingArchetype`, which calls:

- `packages/archetypes/src/internal/mounted-fixtures/declareSwingSeat.ts#declareSwingSeat`, which builds the declaration. The hanging length, the seat's drop below the pivot and the chains' places are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`, which returns the compiled model and throws the findings of a refused one. It computes no model value.

The seat's mass of 4 kg is an authored estimate. The part places, site frames and mass properties are computed by the model compiler.
