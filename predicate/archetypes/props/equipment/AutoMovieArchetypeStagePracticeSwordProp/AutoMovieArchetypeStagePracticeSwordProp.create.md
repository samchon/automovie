# packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePracticeSwordProp.ts#AutoMovieArchetypeStagePracticeSwordProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePracticeSwordProp.ts#AutoMovieArchetypeStagePracticeSwordProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePracticeSwordProp.ts#AutoMovieArchetypeStagePracticeSwordProp.create #f610ae5 Read the fixed shinai choice, length profile, binding and edge declarations and compilation path. -->

The practice sword family sets `kind` to `shinai` before calling `internal/stage-prop-geometry/createStageBladePropArchetype.ts#createStageBladePropArchetype`. The admitted length from `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` is the sole variable dimension for the binding interval and edge span in the sibling `declareStageBladeProp.ts#declareStageBladeProp`. The `IAutoMovieModelDeclaration` also requests a two-hand grip, round guard, shaft and tip. The family returns `AutoMovieArchetype.IConstruction` via `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, with `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` resolving the struts, grip and edge frames and mass properties.
