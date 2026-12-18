# packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model #0000000 Opened the public file, declareEnvironmentModel, declareRigidFrame and the refusal it raises. -->

`model` returns a module that offers a supplied model, with its authored anchors, support and prop facts, as an `IAutoMovieEnvironmentObject`.

The module calls `packages/archetypes/src/internal/environment-declaration/declareEnvironmentModel.ts#declareEnvironmentModel`. For each anchor it calls `packages/archetypes/src/internal/environment-declaration/declareRigidFrame.ts#declareRigidFrame`, which keeps the stated position and rotation when the scale is one and otherwise refuses through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation`.

It reads nothing from the model except its id for a refusal. The environment compiler places the object.
