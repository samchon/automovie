# packages/archetypes/src/nature/AutoMovieArchetypeTent.ts#AutoMovieArchetypeTent.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeTent.ts#AutoMovieArchetypeTent.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeTent.ts#AutoMovieArchetypeTent.create #8b3c834 Opened the function, createTentArchetype, declareTent, TENT_BANDS, TENT_UNHCR, TENT_SLAB, TENT_UNITS and the archetype compile path. -->

`create` is an archetype family for a relief family tent. It declares the walls' box, two roof slabs, a vestibule box at each end, their connections, the four door apertures, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/outdoor-structures/createTentArchetype.ts#createTentArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the frame, wall, door and mass figures from the specification's bands.
- `packages/archetypes/src/internal/outdoor-structures/declareTent.ts#declareTent`, which builds the declaration. The slabs' thickness, the ridge's rise over the wall and a vestibule's reach are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The frame and door figures are read from UNHCR's specification; the slab's share of the width is an authored constant. The part meshes, places and mass properties are computed by the model compiler.
