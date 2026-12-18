# packages/archetypes/src/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create #c0e5ce7 Opened the function, createDoorArchetype, declareDoor, DOOR_BANDS, DOOR_LEAF, DOOR_SWING, DOOR_SIZES, DOOR_UNITS, the door's measure constants, DOOR_BAR and the archetype compile path. -->

`create` is an archetype family. It declares a framed door: jambs, head and leaf, a lever, knob, push plate or pull bar on each face, the hinge or slide, the latch spindle, the aperture and hand sites, a fragment for a hinged leaf, its mass and materials. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-openings/createDoorArchetype.ts#createDoorArchetype`, which computes no value. It states the choices of hinge side, nominal sizes, kind, hardware, backset and lever style over the data of `DOOR_SIZES` and `DOOR_BANDS`, and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which makes the choices and draws the dimensions.
- `packages/archetypes/src/internal/building-openings/declareDoor.ts#declareDoor`, which builds the declaration. Every size and place that follows from the drawn leaf, backset, grip, projection and hardware height, the clear opening and the slide's travel among them, is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The read figures are data: converted from feet and inches by fixed factors. The part places, joint frames and mass properties are computed by the model compiler.
