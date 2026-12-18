# packages/archetypes/src/architecture/interior/AutoMovieArchetypeRange.ts#AutoMovieArchetypeRange.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeRange.ts#AutoMovieArchetypeRange.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeRange.ts#AutoMovieArchetypeRange.create #1d6d12f Opened the function, createRangeArchetype, declareRange, ring, drawAppliance, APPLIANCE_BANDS, APPLIANCE_UNITS, APPLIANCE_LOOK and the archetype compile path. -->

`create` is an archetype family. It declares a freestanding cooker: body, fascia, plinth, oven door and handle, four knobs, four printed zone rings, the hob and zone stacking sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createRangeArchetype.ts#createRangeArchetype`, which holds the zones' read diameters and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawAppliance.ts#drawAppliance`, which holds the request with the cooker's figures of `APPLIANCE_BANDS`, for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the body's depth, the oven door's height and each knob's and zone's place from the drawn cabinet.
- `ring`, in the same file, which only states a circle outline from a fixed radius.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Where the parts and marks stand, their meshes and the mass properties are computed by the model compiler.
