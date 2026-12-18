# packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.remote

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.remote

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.remote #7b49665 Read the whole Device module: the remote member and its entry in PRODUCERS. -->

This member only types the saved `remote` selector: the parameters, seed and construction of the remote-control producer. It runs nothing and computes nothing. `PRODUCERS.remote` in the same module holds `AutoMovieArchetypeRemote.create`, whose own statement is separate.
