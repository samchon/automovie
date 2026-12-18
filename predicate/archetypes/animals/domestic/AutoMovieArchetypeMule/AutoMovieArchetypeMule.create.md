# packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create #826398b Opened the method, the mule producer and profiles, the ear helpers, the equid producer, every tack, site and placement declaration and the shared body declaration, sumArchetypeTerms and derive, to the end. -->

`AutoMovieArchetypeMule.create` is an archetype family producer. It forwards to `packages/archetypes/src/internal/quadruped-anatomy/createMuleArchetype.ts#createMuleArchetype`, which offers a female and a male profile and leaves the choice of sex to `AutoMovieCoreModelCompiler.draw` when none is authored.

The profiles come from `quadruped-anatomy/profileMuleRecipe.ts#profileMuleRecipe`: the sex's read figures and mass, `HORSE_BODY` (whose ears are built by `equine-animation-data/horseEquineEarProfiles.ts#horseEquineEarProfiles`) and `equine-animation-data/muleEquineEarProfiles.ts#muleEquineEarProfiles`, both ending in `profileEquineEarProfiles.ts#profileEquineEarProfiles`.

`equine-equipment/createEquidArchetype.ts#createEquidArchetype` then declares the animal. Its local helpers gather options and carried parts; `lengthenEquid` lays drawn lengths over the body's and `massEquineArchetype` states the mass law where none was read. `declareEquineTack` selects the saddle, stirrup, rein, lead, mane, pillion, trick, harness, bareback, side saddle, surcingle and pack saddle declarations, with `saddleEquinePack` sizing the last; `declareEquineSites` and the `placeEquine*` helpers state places as anchors and casts; `vehicle-structures/declareBars.ts#declareBars` shapes round bars; `quadruped-anatomy/declareQuadrupedBody.ts#declareQuadrupedBody` and the limb, head, skin, joint and entity declarations it calls build the body.

Every dependent sum and product is a law for `AutoMovieCoreModelCompiler.derive`, several of them in the site, tack and placement declarations worded through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, and `AutoMovieCoreModelCompiler.compile`, reached through `AutoMovieArchetype.compile`, builds the model. The method itself computes nothing.
