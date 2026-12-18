# packages/archetypes/src/architecture/structure/AutoMovieArchetypeBellFrame.ts#AutoMovieArchetypeBellFrame.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBellFrame.ts#AutoMovieArchetypeBellFrame.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBellFrame.ts#AutoMovieArchetypeBellFrame.create #15ae2fe Opened the function, createBellFrameArchetype, declareBellFrame, BELL_FRAME_BANDS, deriveModelDimension and the archetype compile path. -->

`create` is an archetype family. It declares a bell in an open timber frame on a plinth: posts, beams, a gable roof, the bell and its clapper, the `step` surface, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createBellFrameArchetype.ts#createBellFrameArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/mounted-fixtures/declareBellFrame.ts#declareBellFrame`, which builds the declaration. The post's section, the eave, the roof's outline, the beams' spans, the bell's bounded radius and every bell part's size are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The plinth's height and step are authored constants. The extrusion, tube and solid meshes, part places and mass properties are computed by the model compiler.
