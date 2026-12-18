# packages/archetypes/src/architecture/interior/AutoMovieArchetypeShower.ts#AutoMovieArchetypeShower.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeShower.ts#AutoMovieArchetypeShower.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeShower.ts#AutoMovieArchetypeShower.create #2a7c53d Opened the function, createShowerArchetype with its declareShower, drawSanitary, SANITARY_BANDS, SANITARY_CONSTRUCTION_ESTIMATES, SANITARY_CONSTRUCTION_CHINA, SANITARY_CONSTRUCTION_CHROME and the archetype compile path. -->

`create` is an archetype family. It declares a transfer shower: tray, three walls, the folding seat and the valve, the `control` knob, the `tray`, `threshold`, `entry` and `seat` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createShowerArchetype.ts#createShowerArchetype`, which calls:

- `packages/archetypes/src/internal/plumbing-fixtures/drawSanitary.ts#drawSanitary`, which holds data: the draw over the shower's bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- its local `declareShower`, which builds the declaration. The stall's outer width and depth, the walls' rise, the seat's run, and the seat's, valve's and floor site's places are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The wall and seat thickness, the valve's radius and turn and the seat's stop short of the entry are authored constants. The part places, the joint frame and the mass properties are computed by the model compiler.
