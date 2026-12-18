# packages/archetypes/src/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create #fedc675 Opened the public file, createUmbrellaArchetype with declareCanopy, declareFurled and the runner constants, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of an open or furled stick umbrella. It declares the handle and shaft, an open canopy disc or the repeated ribs on their hinges with the `runner` slider, the `grip` and `canopy` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createUmbrellaArchetype.ts#createUmbrellaArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and takes the model's figures.
- `packages/archetypes/src/internal/handheld-accessories/createUmbrellaArchetype.ts#declareCanopy`, the open form.
- `packages/archetypes/src/internal/handheld-accessories/createUmbrellaArchetype.ts#declareFurled`, the closed form, whose ribs follow the runner by a slider crank law that the compiler tables.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states radii, shaft length, rib, stretcher and runner place as laws of `AutoMovieCoreModelCompiler.derive` (model compiler). The rib's factor holds the sine of the constant open angle.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, repeated ribs, crank tables and mass properties are computed by the model compiler.
