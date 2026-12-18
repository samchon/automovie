# packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.volleyballNet

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.volleyballNet

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.volleyballNet #f50bc3b Read the member signature, PRODUCERS and the volleyball net factory. -->

The volleyball member declares how the net's producer is called. The `PRODUCERS` table implements it with `AutoMovieArchetypeVolleyballNet.create`, which resolves the FIVB class in the model compiler's draw and declares the net, antennas and posts. No step of that factory computes a mesh, mass or frame outside the compiler.
