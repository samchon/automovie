# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` forwards the caller's prepared bodies, sampled seconds, staged pair lists, coordinate freedoms, pose/lean/hold callbacks, slack and optional work observer to `src/internal/way-search/findWay.ts#findWay`. It returns departure curves for each freedom and the worst remaining pair miss (or null), with findings for unsupported/endpoint/unsolved cases. Inputs are all caller-supplied; Physics owns the detour search and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only sampled seconds and active freedom coordinates are searched; if the declared way already clears all pairs, no key is added and no detour pose is computed. At most one extra key at the deepest second, up to eight candidate sides compared by one pose each, and at most ten poses at the deepest second; the search reads only the given seconds.
- Animation separation: Reviewed and applied. The search adjusts caller-supplied freedom curves around obstacles; no dynamics simulation starts, no authored pose is overridden and no supplied curve, timing or attachment is mutated on success or failure (failed placements return findings with the best-effort way).
- Relative-frame coupling: Reviewed and applied. Place/lean/hold callbacks map departures to world pose at each second; the way is read from supplied frames and never re-simulates carrier motion. Each pair is evaluated at the supplied seconds independently; no reaction group is solved.
- Clearance pruning: Reviewed and applied. Each pair query uses prepared balls before narrowphase (`readClearanceEnd` style); seconds with zero departure keep cached misses and do not re-query; `hold` filters departures to joint-admissible poses before pose/query.
- Continuous clearance: Reviewed and inapplicable to a formal interval proof: the way is evaluated at the supplied sample seconds, and the contract explicitly states motion between them is not seen. The slack accounts for sampled gap margin, but it cannot certify between samples; unresolved misses are returned as `left`.
- Geometric refinement: Reviewed and applied. The search inserts one eased key at the deepest second and, where the breach persists beside it, holds one key over all missed seconds as far as `hold` permits. It is bounded to at most one additional key per pass, eight side trials, ten deepest-second poses, and each second placed at most three times; if a second obstacle, pocket, or endpoint miss remains, it returns `left` with the best way rather than iterating without bound.
- Approximation: Reviewed and applied. Departures are authored as curves with ease in/out (zero derivative at ends) and evaluated only at given seconds; a slack margin is required for gaps, and a pair still missed is reported with nearest second/missing metres. The best-effort way is returned when no feasible detour exists.
- Total cost: Reviewed and applied. With N seconds the search places N declared poses, at most ten extra at the deepest second, and at most three placements per second in later passes; a clear way costs one pose and one pair query per active second. `work` counts pose calls, pair queries and detour attempts; prepared grounds/trees are shared across calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The search prepares its grounds, per-second declared poses and pair lists once per request; pose/lean/hold and prepared bodies are caller-owned and not mutated. Working state, best-way candidates and failure records are request-scoped and released on return; no state survives for another request and no global cache exists. An edit to the way or obstacles starts a fresh search from the current supplied data.

- satisfied: true
