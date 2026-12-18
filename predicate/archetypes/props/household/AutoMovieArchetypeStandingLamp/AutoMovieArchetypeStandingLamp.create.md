# packages/archetypes/src/props/household/AutoMovieArchetypeStandingLamp.ts#AutoMovieArchetypeStandingLamp.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeStandingLamp.ts#AutoMovieArchetypeStandingLamp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeStandingLamp.ts#AutoMovieArchetypeStandingLamp.create #e11b343 Opened the public file, createStandingLampArchetype, drawLight, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a table or floor lamp. It declares the base plate, stem and shade with its own mass, the `grip` and `light` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/practical-lighting/createStandingLampArchetype.ts#createStandingLampArchetype`, which calls:

- `packages/archetypes/src/internal/practical-lighting/drawLight.ts#drawLight`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states the plate's thickness, the radii and the shade's lower edge as laws of `AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The base, stem and shade mass figures are constants. The meshes and mass properties are computed by the model compiler.
