# packages/archetypes/src/sport/equipment/AutoMovieArchetypeRacket.ts#AutoMovieArchetypeRacket.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRacket.ts#AutoMovieArchetypeRacket.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRacket.ts#AutoMovieArchetypeRacket.create #0c83c41 Opened create, createRacketArchetype and declareRacket with its tennis head. -->

The racket family covers five sports. It declares a handle, a throat when the head stands clear of the handle, the head, the tennis frame and string net, and the grip, throat, face and sweet-spot sites. The result is an `IResult` construction.

`create` returns `packages/archetypes/src/internal/racquet-geometry/createRacketArchetype.ts#createRacketArchetype`. It draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` from the kind's bands, declares with `packages/archetypes/src/internal/racquet-geometry/declareRacket.ts#declareRacket` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The head's station on the racket, the grip's top seen from the head, the frame's opening and the throat's neck follow drawn figures, so `AutoMovieCoreModelCompiler.derive` evaluates each. The neck is a square root, stated as two laws: the squared half-width first, then its half power. The outlines' radii, the grip's radius and both sides of the neck and prongs are such laws too. Strings, holes, limb and mass properties are built by the model compiler.
