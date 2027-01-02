# Physics contracts

## Ownership and demand

Name the requested result and its [owner](../mission/SKILL.md). Trace each calculation to the caller's inputs and the result or finding that needs it.

Trace how the same implementation handles different valid inputs. Reject branches or parameters tailored to one subject, including in helpers and fallbacks.

Leave static spatial queries to Geometry and motion compilation and scheduling to Kinematics.

## Calculation, accuracy and efficiency

In the external predicate file, write a Markdown list with one `Title: answer` item per [optimization](../../../../../.agents/skills/optimization/SKILL.md) checkbox below.

State whether you reviewed the optimization and whether you applied it. Justify both decisions, including skipped review, rejection or inapplicability.

Cite the production paths and symbols that establish each conclusion. Derive work counts and error bounds from the inputs, control flow and geometry. Explain the cause and remedy for each missed saving. Identify unresolved paths and explain why they remain open.

- [ ] Requested work: Show zero work for skipped calculations and positive counts for required ones.
- [ ] Physical response: Trace animation to curves and targets. Establish zero simulation starts even on unsupported inputs.
- [ ] Coupling: Trace shared frames and attachment intervals. Give group counts and sizes.
- [ ] Collision pruning: Count candidate pairs, broadphase visits, narrowphase queries and winding evaluations. Justify each omission by a bound.
- [ ] Continuous clearance: Prove each exclusion over the full interval with outward-rounded bounds on both surfaces' motion. Check for intervening breaches.
- [ ] Contact and convergence: Count solver rounds. Show how the stopping bound meets the requested tolerance. Preserve active attachments and timing. Report unresolved contact as undecided.
- [ ] Approximation: Bound interpolation and fitting errors conservatively between contact changes. Verify direct geometric evaluation or an undecided finding outside the fit or when the bound cannot decide.
- [ ] Total cost: Compare operations and allocations for the whole request on identical inputs at equal accuracy. Include preparation, reads, fallbacks and release. Count savings from simpler formulas or representations. Give an input-derived work bound the optimized method meets and the unoptimized method exceeds.

## Reuse and preparation

Trace each result and its findings from the owning operation through helpers and fallbacks to callers. Reject duplicate calculations.

Justify direct calculation or preparation. Prepare required data once per request before reads, including collision hierarchies and invariant wave coefficients. Verify zero preparation from the first read onward.

Trace pose queries to the prepared bodies and ordered pairs. Show how steps reuse the hierarchy and how each pair list's margin covers motion since preparation.

Across steps and edits, preserve valid results and ordered findings. Verify zero rebuilds or repeated searches for valid candidate pairs and coupled groups.

Recompute only invalidated results on demand. Trace invalidation through edits and undo to show why results and ordered findings agree with a fresh calculation.

Reject global caches and cache hits that conceal repeated preparation.
