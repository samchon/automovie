# packages/archetypes/src/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.create #0b840fc Opened the function, createHighChairArchetype with declareHighChair, HIGH_CHAIR_BANDS, HIGH_CHAIR_UNITS and the archetype compile path. -->

`create` is an archetype family for a high chair. It declares four splayed legs, the seat shell, the back, their connections, the `seat` contact, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/seat-geometry/createHighChairArchetype.ts#createHighChairArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits and draws the footprint, heights, seat sizes and mass.
- `packages/archetypes/src/internal/seat-geometry/createHighChairArchetype.ts#declareHighChair`, which builds the declaration. The back's height and each leg's foot are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The leg diameter and shell thickness are authored estimates. The strut and box meshes and the mass properties are computed by the model compiler.
