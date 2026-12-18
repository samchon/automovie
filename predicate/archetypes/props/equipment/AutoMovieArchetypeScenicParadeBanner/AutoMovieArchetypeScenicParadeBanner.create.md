# packages/archetypes/src/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create #8ad8c10 Checked both pole declarations and the model compilation path. -->

The parade banner family passes the fixed measures and seed through `internal/handheld-accessories/createScenicParadeBannerArchetype.ts#createScenicParadeBannerArchetype` to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. Its sibling `declareScenicParadeBanner.ts#declareScenicParadeBanner` describes a panel, two cylinders and a face in `IAutoMovieModelDeclaration`. Each grip spans the difference between the family’s pole and panel heights. The declaration connects the pole tops to opposite panel edges. The model adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction` after `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` places both poles and resolves grip frames and mass properties.
