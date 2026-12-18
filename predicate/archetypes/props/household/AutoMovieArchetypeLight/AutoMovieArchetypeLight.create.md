# packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.create #6e3868b Opened the public file, createLightArchetype, the candle, fire torch, pendant, standing lamp and lantern factories, drawLight, sumArchetypeTerms and the archetype compile path. -->

`create` replays a saved practical light of six kinds. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/practical-lighting/createLightArchetype.ts#createLightArchetype`, which selects by kind one of:

- `packages/archetypes/src/internal/practical-lighting/createCandleArchetype.ts#createCandleArchetype`, the taper.
- `packages/archetypes/src/internal/practical-lighting/createFireTorchArchetype.ts#createFireTorchArchetype`, the torch with a wick head.
- `packages/archetypes/src/internal/practical-lighting/createPendantLampArchetype.ts#createPendantLampArchetype`, the hanging shade.
- `packages/archetypes/src/internal/practical-lighting/createLanternArchetype.ts#createLanternArchetype`, the lantern with its raised bail.
- `packages/archetypes/src/internal/practical-lighting/createStandingLampArchetype.ts#createStandingLampArchetype`, the table and floor lamps.

Each calls `packages/archetypes/src/internal/practical-lighting/drawLight.ts#drawLight` for the draw data and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler). Their runtime sizes are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), directly or through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`. Each ends in `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
