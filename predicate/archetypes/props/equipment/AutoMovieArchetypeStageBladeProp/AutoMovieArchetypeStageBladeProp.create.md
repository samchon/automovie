# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageBladeProp.ts#AutoMovieArchetypeStageBladeProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageBladeProp.ts#AutoMovieArchetypeStageBladeProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageBladeProp.ts#AutoMovieArchetypeStageBladeProp.create #6f181b9 Read all five profiles, the draw, the part and site branches and the model adapter. -->

The blade family forwards kind, length, id and seed to `internal/stage-prop-geometry/createStageBladePropArchetype.ts#createStageBladePropArchetype`. The family length table supplies an omitted length to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. The sibling `declareStageBladeProp.ts#declareStageBladeProp` describes the grip, shaft, cap and guard in `IAutoMovieModelDeclaration`. Profile proportions and the grip radius limit depend only on this blade’s length. The sabre adds a bow, the shinai a binding and both supply an edge span. The model compiler builds and places the parts, sites and foam mass in `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`. The adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns the resulting `AutoMovieArchetype.IConstruction`.
