# packages/archetypes/src/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create #6ad03bd Opened the function, createHalter, fitEquineTack, declareHalter, declareBoxes, sumArchetypeTerms, the compiler's derive and the archetype compile path. -->

`create` is an archetype family. It declares a halter: the crown, noseband and cheek straps as boxes, their anchors on the head, a `grip` and a `seat` site, the mass and the leather material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/equine-equipment/createHalter.ts#createHalter`, which builds the request from the head's measures:

- `packages/archetypes/src/internal/equine-equipment/fitEquineTack.ts#fitEquineTack` holds the family's data: a band of the one measured length, positive values only, made by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` belongs to the model compiler and admits the two measures.
- `packages/archetypes/src/internal/equine-equipment/declareHalter.ts#declareHalter` builds the declaration. It turns its box rows into parts and connections with `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes`, which only rearranges the rows.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The noseband's height along the head and the two strap lengths across it follow from the head's measures. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` computes all three from the laws the declaration states. The straps' signed places at the head's radius on either side also come from that operation: `declareHalter` passes the side's sign and the radius to `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which forms the law. Part placement, mass properties and site frames are computed by the model compiler.
