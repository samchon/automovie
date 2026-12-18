# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction #30f67be Opened resolveModelPartFriction and both of its refusal paths. -->

The measured friction of a part against a material. It returns an admission of `IAutoMovieModelFriction`.

It reads the part's material with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.surface` and passes it to `internal/physical-properties/resolveModelPartFriction.ts#resolveModelPartFriction`, which:

- asks `@automovie/core#AutoMovieCoreModelMaterial.friction` for the sourced pair: model compiler's material table;
- for a part without a surface, builds the refusal of `physical-properties/undeclaredFrictionArchetype.ts#undeclaredFrictionArchetype` through `createArchetypeError` and `refusedArchetypeConstruction`;
- for an unmeasured pair, calls `seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation` with the keys of the friction table.

No coefficient is interpolated or assumed.
