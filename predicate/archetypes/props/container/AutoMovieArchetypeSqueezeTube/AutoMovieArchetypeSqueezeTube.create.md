# packages/archetypes/src/props/container/AutoMovieArchetypeSqueezeTube.ts#AutoMovieArchetypeSqueezeTube.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeSqueezeTube.ts#AutoMovieArchetypeSqueezeTube.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeSqueezeTube.ts#AutoMovieArchetypeSqueezeTube.create #1c92902 Opened the public file, createSqueezeTubeArchetype, drawCareItem, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a squeeze tube. It declares the tube, its cap with a `cap` knob, the `grip` and `face` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createSqueezeTubeArchetype.ts#createSqueezeTubeArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/drawCareItem.ts#drawCareItem`, which holds the draw data: the tube diameters and each one's length band.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the body length, the cap radius and the twist aperture.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states the tube radius as a law for the same compiler.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places, the cap's turn and mass properties are computed by the model compiler.
