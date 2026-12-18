# packages/archetypes/src/props/equipment/AutoMovieArchetypeSledgehammer.ts#AutoMovieArchetypeSledgehammer.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSledgehammer.ts#AutoMovieArchetypeSledgehammer.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSledgehammer.ts#AutoMovieArchetypeSledgehammer.create #b4c927a Opened the public method, createSledgehammerArchetype, its bands and the archetype constructor. -->

A sledgehammer or pickaxe is an Archetype family: a head box, a handle strut, the connection that seats the head, a striking face surface, a two-hand bar and steel mass, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. The swing is declared nowhere here.

`internal/hand-tool-geometry/createSledgehammerArchetype.ts#createSledgehammerArchetype` writes the request, including the rule that the whole weighs at least its head and hickory handle as linear terms, and the records. `SLEDGEHAMMER_UNITS`, the handle radius and the handle weight are data; `SLEDGEHAMMER_BANDS` states staged ranges with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of` over `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The Model compiler settles kind, length, head, head mass and mass in `AutoMovieCoreModelCompiler.draw`, where it also applies that weight rule, and `AutoMovieCoreModelCompiler.derive` subtracts the head's height from the length for the held handle.

`core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` then asks `AutoMovieCoreModelCompiler.compile` to assemble the tool. Its subject is given `AutoMovieCoreCompiledModel.prepare` as reader, `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` for the standing state and `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` for head and whole masses.
