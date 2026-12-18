# packages/archetypes/src/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeHobble.ts#AutoMovieArchetypeHobble.create #0c872fb Read every overload, createHobble, declareHobble, shapeAnnularFitting and the compile path. -->

An archetype family: two leather cuffs as tube shapes, their places on either side of the origin, the strap as a line between them, the mass and the material. No motion. The result type is `AutoMovieArchetype.IConstruction`.

Both call forms only pick the cannon radius and the parameters out of the arguments and pass them to `packages/archetypes/src/internal/equine-equipment/createHobble.ts#createHobble`.

What `createHobble` reaches:

| Callee | Role |
| --- | --- |
| `packages/archetypes/src/internal/equine-equipment/fitEquineTack.ts#fitEquineTack` | Data: the band of one fitted, positive length, through `AutoMovieArchetypeBand.metres` |
| `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` | Model compiler: admits both lengths and the declared row that the strap clears two cannons by both cuffs |
| `packages/archetypes/src/internal/equine-equipment/declareHobble.ts#declareHobble` | Builds the declaration |
| `packages/archetypes/src/internal/equine-equipment/shapeAnnularFitting.ts#shapeAnnularFitting` | Builds the tube declaration of one cuff from radii and width |
| `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` | Model compiler, through `AutoMovieCoreModelCompiler.compile`; the archetype's constructor then uses `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`, which read and copy the compiled result |

The cuff's outer radius and half the strap's length depend on the fitting, so `AutoMovieCoreModelCompiler.derive` computes them from stated laws. The tube, the line's ends and drawn length, and the mass properties are computed by the model compiler.
