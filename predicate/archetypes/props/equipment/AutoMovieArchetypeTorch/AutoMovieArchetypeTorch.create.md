# packages/archetypes/src/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create #786506c Opened the public method, createTorchArchetype, the torch model table and constants and the archetype constructor. -->

The electric flashlight is an Archetype family: barrel and head struts, a switch declared as a button joint with its travel, a barrel grip, a lens surface and aluminium mass, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. The beam and the press motion are not computed here.

`internal/practical-lighting/createTorchArchetype.ts#createTorchArchetype` offers the two Maglite rows of `TORCH_MODELS` as whole figures and writes the parts, joint and sites. `TORCH_UNITS`, `TORCH_HEAD`, `TORCH_HEAD_DIAMETER` and `TORCH_PRESS` are data. The barrel radius and the grip's mid height are halves of drawn figures, laws that `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` hands to `AutoMovieCoreModelCompiler.derive` (model compiler).

`AutoMovieCoreModelCompiler.draw` picks the model and its length, diameter and mass. `AutoMovieCoreModelCompiler.derive` cuts the head's length from the overall length for the barrel and drops the switch 0.02 below that.

The joint frame and part placement are solved by `AutoMovieCoreModelCompiler.compile`, reached through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. The torch then holds a model reader from `AutoMovieCoreCompiledModel.prepare`, its unpressed pose from `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and its mass and contacts from `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
