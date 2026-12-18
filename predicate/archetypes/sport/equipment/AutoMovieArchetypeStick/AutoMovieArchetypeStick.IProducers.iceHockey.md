# packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.iceHockey

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.iceHockey

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.iceHockey #47b0796 Opened the member, PRODUCERS and STICK_PRODUCERS, and the producer each names, to the end. -->

`iceHockey` is a member of the producers contract: a call signature, with no body, that returns an ice hockey stick's `IConstruction`. As a type it computes nothing.

Two objects implement it. `packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.PRODUCERS.iceHockey` names `packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.create`, and `packages/archetypes/src/internal/sport-implements/STICK_PRODUCERS.ts#STICK_PRODUCERS.iceHockey` names `packages/archetypes/src/internal/sport-implements/createIceHockeyStickArchetype.ts#createIceHockeyStickArchetype`, which the former calls. Behind both lie the model compiler's draw of the stick bands as `drawStick` states them, `declareIceHockeyStick` with its derived shaft run, and compilation.
