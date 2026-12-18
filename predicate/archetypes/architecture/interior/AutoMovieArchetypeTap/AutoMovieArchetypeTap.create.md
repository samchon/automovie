# packages/archetypes/src/architecture/interior/AutoMovieArchetypeTap.ts#AutoMovieArchetypeTap.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeTap.ts#AutoMovieArchetypeTap.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeTap.ts#AutoMovieArchetypeTap.create #0577d9b Opened the function, createTapArchetype, TAP_BANDS, TAP_UNITS, TAP_SPOUT, TAP_TURN and the archetype compile path. -->

`create` is an archetype family. It declares a single-lever mixer tap: body, spout and lever, the `lever` knob, the `spout` socket, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createTapArchetype.ts#createTapArchetype`, which builds the declaration and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions from their bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the body's radius, the spout's axis height, the lever hub's height and the socket's reach.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The spout's diameter and the lever bar's size are authored constants. The part places, the joint frame and the mass properties are computed by the model compiler.
