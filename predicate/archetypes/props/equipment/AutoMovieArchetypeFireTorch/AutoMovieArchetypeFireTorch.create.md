# packages/archetypes/src/props/equipment/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.create #493a0b0 Opened the public method, createFireTorchArchetype, drawLight, the fire torch bands and the archetype constructor. -->

This method is the Archetype family of a period torch prop. It declares a shaft strut, a head strut round its top, a mid-shaft power grip, an upward light socket and composite mass, and returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. No flame and no motion are declared.

`internal/practical-lighting/createFireTorchArchetype.ts#createFireTorchArchetype` takes its draw request from `internal/practical-lighting/drawLight.ts#drawLight`, which only arranges the light kinds and their bands. The `fireTorch` entry of `LIGHT_BANDS` is stated with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. Radii and the mid-shaft height are halves of drawn figures, each written by `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` as a law for the compiler's `derive`.

`AutoMovieCoreModelCompiler.draw` settles length, both diameters and mass; `AutoMovieCoreModelCompiler.derive` takes the head's height, equal to its diameter, from the length to give the held shaft.

The declaration is finished by `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, whose `AutoMovieCoreModelCompiler.compile` call resolves the struts. It equips the torch with a reader from `AutoMovieCoreCompiledModel.prepare`, a pose from `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and a body from `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
