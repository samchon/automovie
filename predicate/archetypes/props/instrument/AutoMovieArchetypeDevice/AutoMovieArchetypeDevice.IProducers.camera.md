# packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.camera

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.camera

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.camera #ffee541 Read the whole Device module: the camera member and its entry in PRODUCERS. -->

This member only types the saved `camera` selector: the parameters, seed and construction of the compact camera producer. It runs nothing and computes nothing. `PRODUCERS.camera` in the same module holds `AutoMovieArchetypeCamera.create`, whose own statement is separate.
