# packages/archetypes/src/props/container/AutoMovieArchetypeLiddedCase.ts#AutoMovieArchetypeLiddedCase.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeLiddedCase.ts#AutoMovieArchetypeLiddedCase.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeLiddedCase.ts#AutoMovieArchetypeLiddedCase.create #0b4dad3 Opened the public file, createLiddedCaseArchetype with within and board and the stop constant, and the archetype compile path. -->

`create` is an archetype of a lidded plywood case. It declares six boards, the lid's `hinge` joint with its stop, the gated `inside` cavity, the `top`, `label`, `lid`, `left` and `right` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createLiddedCaseArchetype.ts#createLiddedCaseArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the room inside the walls.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The hinge stop is a read constant. The meshes, part places, lid swing and mass properties are computed by the model compiler.
