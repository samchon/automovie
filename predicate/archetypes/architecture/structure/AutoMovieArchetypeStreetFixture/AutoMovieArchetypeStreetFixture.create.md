# packages/archetypes/src/architecture/structure/AutoMovieArchetypeStreetFixture.ts#AutoMovieArchetypeStreetFixture.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeStreetFixture.ts#AutoMovieArchetypeStreetFixture.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeStreetFixture.ts#AutoMovieArchetypeStreetFixture.create #22492e1 Opened the function, createStreetFixtureArchetype, drawStreetFixture, STREET_FIXTURE_BANDS, STREET_FIXTURE_MODELS, the five producers' statements and the archetype compile path. -->

`create` is an archetype family read from a saved recipe. Its `kind` selects a traffic cone, bollard, hydrant, lamp post or sign post, and it returns `AutoMovieArchetype.IConstruction`. It states no motion and computes no value.

It calls `packages/archetypes/src/internal/street-fixtures/createStreetFixtureArchetype.ts#createStreetFixtureArchetype`, which holds the choice and calls:

- `packages/archetypes/src/internal/street-fixtures/drawStreetFixture.ts#drawStreetFixture`, which states each kind's bands and models and calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- one of `packages/archetypes/src/internal/street-fixtures/declareTrafficCone.ts#declareTrafficCone`, `declareBollard.ts#declareBollard`, `declareFireHydrant.ts#declareFireHydrant`, `declareLampPost.ts#declareLampPost` or `declareSignPost.ts#declareSignPost` in the same folder, each of which builds its kind's declaration and derives its sizes through the model compiler.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
