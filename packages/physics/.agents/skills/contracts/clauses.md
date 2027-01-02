# Physics contracts

## Ownership and demand

Name the requested geometric measurement, witness or explicit non-animation operation and its [owner](../mission/SKILL.md). Trace each calculation to the caller's supplied paths, shapes, tolerances and the result or finding that needs it.

Trace how the same implementation handles unrelated valid inputs. Reject branches, constants or parameters tailored to one action, model, subject or rig, including in helpers and fallbacks.

Keep `@automovie/physics` strictly separated from animation generation, playback and fallback paths. Leave static spatial queries to Geometry and motion compilation, pose solving, scheduling and relative-frame attachment playback to Kinematics. Never run dynamics simulation, gravity, mass, volume, inertia, center of mass, equilibrium or unrequested collision checks to generate, repair or validate animation.

Enforce a single owner per shared algorithm. In shipped source, import external implementations only from the public root of `@automovie/geometry` alongside `@automovie/interface`, with `@automovie/compiler` injecting host contracts.

## Calculation, accuracy and efficiency

In the external predicate file, write a Markdown list with one `Title: answer` item per [optimization](../../../../../.agents/skills/optimization/SKILL.md) checkbox below.

State whether you reviewed the optimization and whether you applied it. Justify both decisions, including skipped review, rejection or inapplicability.

Cite the production paths and symbols that establish each conclusion. Derive work counts and error bounds from the inputs, control flow and geometry. Explain the cause and remedy for each missed saving. Identify unresolved paths and explain why they remain open.

- [ ] Requested work: Show zero work for skipped measurements, unrequested collision pairs and excluded dynamics calculations, and positive counts only for explicitly requested geometric queries.
- [ ] Animation separation: Establish zero dynamics simulation starts, zero physics-driven pose overrides and zero mutations of supplied curves, timings or attachments, including on unsupported inputs and failure paths.
- [ ] Relative-frame coupling: Trace supplied shared frames and attachment intervals without re-simulating carrier motion. Give group counts and sizes.
- [ ] Clearance pruning: For explicitly requested clearance or intersection checks, count candidate pairs, broadphase visits, narrowphase queries and winding evaluations. Justify each omission by an outward-rounded bound.
- [ ] Continuous clearance: Prove each exclusion over the full requested interval with outward-rounded bounds on both supplied surfaces' motion. Check for intervening breaches without relying on discrete frame samples alone.
- [ ] Geometric refinement: Count bisection or root-refinement rounds on supplied paths. Show how the stopping bound meets the requested tolerance. Report exhausted budgets or unresolved spans as undecided without relaxing tolerances.
- [ ] Approximation: Bound interpolation and fitting errors conservatively across supplied curve or attachment intervals. Verify direct geometric evaluation or an undecided finding outside the fit or when the bound cannot decide.
- [ ] Total cost: Compare operations and allocations for the whole request on identical inputs at equal accuracy. Include preparation, reads, fallbacks and release. Count savings from simpler formulas or representations. Give an input-derived work bound the optimized method meets and the unoptimized method exceeds.

## Reuse and preparation

Trace each measurement, witness and finding from the owning operation through helpers and fallbacks to callers. Reject duplicate calculations.

Justify direct calculation or preparation from query count and storage cost. Prepare required spatial hierarchies and invariant geometric data once per request before reads. Verify zero preparation and zero rebuilds from the first read onward.

Trace arbitrary-seek and interval queries to the prepared bodies and ordered pairs without frame-by-frame simulation state or history accumulation. Show how probes reuse prepared hierarchies and pair bounds across arbitrary query times and orders.

Across arbitrary seeks, interval probes and edits, preserve valid results, candidate-pair proofs and ordered findings. Verify zero rebuilds or repeated searches for valid candidate pairs and coupled groups.

Recompute only invalidated measurements on demand. Trace invalidation through edits and undo to show why results and ordered findings agree with a fresh calculation.

Keep mutable collision, clearance and winding state request-scoped. Reject global caches and cache hits that conceal repeated preparation.
