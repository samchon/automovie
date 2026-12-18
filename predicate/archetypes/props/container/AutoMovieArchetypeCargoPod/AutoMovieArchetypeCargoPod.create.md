# packages/archetypes/src/props/container/AutoMovieArchetypeCargoPod.ts#AutoMovieArchetypeCargoPod.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeCargoPod.ts#AutoMovieArchetypeCargoPod.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeCargoPod.ts#AutoMovieArchetypeCargoPod.create #da269c9 Opened the public file, createCargoPodArchetype, drawScenicContainer, declareScenicStack, declareScenicSupport and the archetype compile path. -->

`create` is an archetype of a fictional cargo pod. It declares three tapered eight-sided sections, the `top` support, the bottom `mount` socket, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createCargoPodArchetype.ts#createCargoPodArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawScenicContainer.ts#drawScenicContainer`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/declareScenicStack.ts#declareScenicStack`, whose section radii and heights go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/container-geometry/declareScenicSupport.ts#declareScenicSupport`, the cap's supported rectangle.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The section shares are authored constants. The meshes, part places and mass properties are computed by the model compiler.
