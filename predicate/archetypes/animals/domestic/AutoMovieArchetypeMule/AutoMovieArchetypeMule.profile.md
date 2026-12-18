# packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.profile

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.profile

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.profile #731e996 Opened the method, profileMuleRecipe, HORSE_BODY and the three ear profile helpers. -->

A shared-base datum builder: it returns one mule sex's equid profile from the figures passed in, with no motion and no model built.

It forwards to `packages/archetypes/src/internal/quadruped-anatomy/profileMuleRecipe.ts#profileMuleRecipe`, which holds the mule's names and bands, takes the figures' mass as it stands and spreads `HORSE_BODY` with the mule's own ears.

- `packages/archetypes/src/internal/equine-animation-data/muleEquineEarProfiles.ts#muleEquineEarProfiles` selects the donor rows of the sex and states their sums as laws.
- `packages/archetypes/src/internal/equine-animation-data/horseEquineEarProfiles.ts#horseEquineEarProfiles` states the head count, the means and the transferred breadth of the ears that `HORSE_BODY` carries before they are replaced.
- `packages/archetypes/src/internal/equine-animation-data/profileEquineEarProfiles.ts#profileEquineEarProfiles` states the ears' length, width and plate thickness over the height as laws.

Every law is evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
