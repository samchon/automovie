# packages/archetypes/src/props/household/AutoMovieArchetypeCloth.ts#AutoMovieArchetypeCloth.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCloth.ts#AutoMovieArchetypeCloth.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCloth.ts#AutoMovieArchetypeCloth.create #f0475c2 Opened the public file, createCloth with loose, flag and the staff density and corner constants, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a towel, a sheet or a flag on its staff. It declares the panel, four corner pinches or the staff and its `grip`, mass by area or density and fabric. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/textile-geometry/createCloth.ts#createCloth`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/textile-geometry/createCloth.ts#loose`, the flat towel or sheet, whose mass the compiler takes from the areal mass.
- `packages/archetypes/src/internal/textile-geometry/createCloth.ts#flag`, the staff and sewn panel. Its clear staff, radius and hold height go through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, and the panel's volume density through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The staff density is a provisional constant. The meshes and mass properties are computed by the model compiler.
