# packages/archetypes/src/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create #adb55a8 Opened create, createSphericalBallArchetype, drawBall, refuseArchetypeVariant, declareSphericalBall, declareBallSites, the diameter band helper, the band table and the contact table. -->

A family function for a round ball of one sport. It declares a sphere resting on the floor, a grip and a top surface, mass, material and the sport's measured contact data.

The body is one call to `packages/archetypes/src/internal/ball-equipment/createSphericalBallArchetype.ts#createSphericalBallArchetype`: it refuses a kind outside the spherical list through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, `packages/archetypes/src/internal/ball-equipment/drawBall.ts#drawBall` states the request with every kind's bands as data, `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` picks the diameter and mass from the sport's bands, `packages/archetypes/src/internal/ball-equipment/declareSphericalBall.ts#declareSphericalBall` declares with the sites of `packages/archetypes/src/internal/ball-equipment/declareBallSites.ts#declareBallSites`, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` has the model compiler build it. The diameter bands come from rule circumferences through `packages/archetypes/src/internal/ball-equipment/ballDiameterBand.ts#ballDiameterBand`, constant data written once.

The sphere's radius is read from the drawn diameter by `AutoMovieCoreModelCompiler.derive`. Rebound heights become restitution in a table of constants. The choice between one hand and two is a threshold on the diameter, not a computed value.
