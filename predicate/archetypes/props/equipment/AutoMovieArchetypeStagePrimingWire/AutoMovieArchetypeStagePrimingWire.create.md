# packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePrimingWire.ts#AutoMovieArchetypeStagePrimingWire.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePrimingWire.ts#AutoMovieArchetypeStagePrimingWire.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStagePrimingWire.ts#AutoMovieArchetypeStagePrimingWire.create #e3c01ef Read the hand tool choice builder, wire draw, ring and stem declaration and model adapter. -->

The wire family selects `primingWire` through `internal/hand-tool-geometry/createStagePrimingWireArchetype.ts#createStagePrimingWireArchetype`. The adjacent `drawHandTool.ts#drawHandTool` and its local `option` collect figures and bands for `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. In `declareStagePrimingWire.ts#declareStagePrimingWire` the model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` subtracts the fixed ring size from total length. The ring carries a precision grip and the stem carries the end face. The `AutoMovieArchetype.IConstruction` result passes through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` to expose the parts, contacts and mass computed by `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`.
