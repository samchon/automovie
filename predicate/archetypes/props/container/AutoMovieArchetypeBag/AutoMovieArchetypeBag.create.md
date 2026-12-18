# packages/archetypes/src/props/container/AutoMovieArchetypeBag.ts#AutoMovieArchetypeBag.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBag.ts#AutoMovieArchetypeBag.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBag.ts#AutoMovieArchetypeBag.create #969a96b Opened the public file, createBagArchetype with drawBag, declareBag, declareFittings, join, declareCarry, declareToteWalls, declareShoulderStraps and declarePull, its law helpers and pull constants, and the archetype compile path. -->

`create` is an archetype family of seven bag kinds. It declares the body, a tote's walls, the handles, straps and a suitcase's pull bar with its `telescope` slider, the grip, aperture and surface sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#createBagArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#drawBag`, which holds the draw data: each kind's bands, models and pull heights.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declareBag`, which builds the declaration and calls `declareFittings`.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declareFittings`, which selects the fittings by kind and combines them with `join`.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#join`, which concatenates parts, connections, joints and sites.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declareCarry`, a bar on two risers.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declareToteWalls`, the walls, `opening` and `inside`.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declareShoulderStraps`, a backpack's straps.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#declarePull`, the telescopic pull bar.
- `packages/archetypes/src/internal/container-geometry/createBagArchetype.ts#law`, with `scaled` and `summed`, through which every size that follows from a drawn dimension goes to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The handle clearance and length, the webbing and post radii and the pull insets are constants. The meshes, part places and mass properties are computed by the model compiler.
