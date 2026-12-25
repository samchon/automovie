# src/film/IAutoMovieRenderFilm.ts#IAutoMovieRenderFilm.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/IAutoMovieRenderFilm.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`film/IAutoMovieRenderFilm.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Exercised through a public export: `precheckCamera.test.ts` and `precheckFilmCamera.test.ts` give `precheckFilm` films with different rigs, occluders and clocks ; verified by CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true
