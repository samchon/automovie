# packages/archetypes/src/furniture/AutoMovieArchetypeLoad.ts#AutoMovieArchetypeLoad.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeLoad.ts#AutoMovieArchetypeLoad.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeLoad.ts#AutoMovieArchetypeLoad.create #362036f Opened the function, createLoadArchetype with drawLoad and declareLoad, LOAD_BANDS, LOAD_CONTENTS, LOAD_UNITS and the archetype compile path. -->

`create` is an archetype family for a crate or a sack. It declares one box, its ground connection, the `left` and `right` end grips, the `top` stacking site, gross mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/furniture-geometry/createLoadArchetype.ts#createLoadArchetype`, which calls:

- `packages/archetypes/src/internal/furniture-geometry/createLoadArchetype.ts#drawLoad`, which holds the draw data: the kind's bands and zero contents when none are given.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/furniture-geometry/createLoadArchetype.ts#declareLoad`, which builds the declaration. The gross mass is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The sizes and masses are recorded bands and the crate grip's depth below the lip is an authored constant. The box mesh, grip places and mass properties are computed by the model compiler.
