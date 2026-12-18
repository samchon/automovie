# packages/archetypes/src/gym/AutoMovieArchetypeBalanceBeam.ts#AutoMovieArchetypeBalanceBeam.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBalanceBeam.ts#AutoMovieArchetypeBalanceBeam.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBalanceBeam.ts#AutoMovieArchetypeBalanceBeam.create #adcb1fe Opened create, createBalanceBeamArchetype and declareBalanceBeam. -->

A family function for the competition beam: a waisted beam section extruded along its length, two stands on two feet, the top surface and a mass.

It returns `packages/archetypes/src/internal/balance-apparatus/createBalanceBeamArchetype.ts#createBalanceBeamArchetype`, which draws the six figures with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, declares through `packages/archetypes/src/internal/balance-apparatus/declareBalanceBeam.ts#declareBalanceBeam` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Where the stands sit along the beam, how tall they are and the outline's half widths and depths depend on drawn figures, and `AutoMovieCoreModelCompiler.derive` evaluates each. Beam, stands and feet are stacked by named faces that the compiler places, and it meshes the section and computes the inertia.
