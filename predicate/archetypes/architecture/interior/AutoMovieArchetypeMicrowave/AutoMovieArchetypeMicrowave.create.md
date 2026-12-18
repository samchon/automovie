# packages/archetypes/src/architecture/interior/AutoMovieArchetypeMicrowave.ts#AutoMovieArchetypeMicrowave.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMicrowave.ts#AutoMovieArchetypeMicrowave.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMicrowave.ts#AutoMovieArchetypeMicrowave.create #d016860 Opened the function, createMicrowaveArchetype, declareMicrowave, drawAppliance, APPLIANCE_BANDS, APPLIANCE_UNITS, APPLIANCE_LOOK and the archetype compile path. -->

`create` is an archetype family. It declares a countertop microwave: walls round the cavity, a control panel and a door leaf, a `door` hinge without travel, the `floor` and `top` stacking sites, its mass and materials. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createMicrowaveArchetype.ts#createMicrowaveArchetype`, which declares the oven and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawAppliance.ts#drawAppliance`, which holds the request: the microwave's read figures of `APPLIANCE_BANDS` and the units.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes every size and offset that depends on the drawn cabinet and cavity: the wall and door thicknesses, the widths of the door side and of the panel, the depth behind the door, and the half sizes that bound the two stacking sites.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The part places, the hinge frame and the mass properties are computed by the model compiler.
