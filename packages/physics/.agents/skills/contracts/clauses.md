# Physics services

## No subject knowledge

The entire call path, with every helper, type, table, branch, constant and name, knows no action, body, body part or kind of object. The same unchanged code serves a person, a horse and a machine. Name the inputs that decide the result and where each comes from: the caller's physical parameters (shapes, masses, joints, materials, contacts, loads, gravity and tolerances), the rig, the declaration or the scene.

Code that grows with the number of motions, bodies or kinds of object shows a wrong design. Delete any part that breaks this clause whole and write it new, whatever its size, users, tests or cost.

## Named method and scaling

Name the published physical law, numerical method or data structure and the [work](../../../../../.agents/skills/development/foreign-source.md#method) it comes from. For pure comparison, state transfer or packaging without a numerical law, state its invariant directly.

For each constant, tolerance and limit, state its origin, its unit and how it rescales under length, mass and time unit changes, distinguishing dimensionless ratios from fixed-metre defaults in [Dynamics](../dynamics/SKILL.md#contact-and-clearance). When a budget or limit can end the work, state what the function returns.

## Request-scoped purity and determinism

Keep all prepared collision, clearance, winding and solver structures strictly request-scoped, with no module-level cache, `WeakMap` or cross-call mutable state, under [Store a result](../../../../../.agents/skills/optimization/reuse.md#decide).

Equal inputs return identical results and findings, independent of wall-clock time or unordered traversal. Within a coupled solve, the order of independent parts or contacts changes the answer by no more than the tolerance under [Order](../../../../../.agents/skills/optimization/work.md#order).

## Conservation, tolerance integrity and staged cost

Never weaken a caller tolerance, drop an active contact, clamp a solution outside its solve or report an unresolved contact, inverted element or exhausted budget as clear or met, under [Dynamics](../dynamics/SKILL.md) and [Accept](../../../../../.agents/skills/optimization/solving.md#accept). Report every assumption, shortfall or conflict in findings alongside the result.

Compute by the cheapest method that gives the answer under [Choose the work](../../../../../.agents/skills/optimization/work.md#method): evaluate closed forms directly, prune pairs by certified bounds before narrowphase or winding queries and guard pruning with deterministic work counts rather than wall-clock timers.

Assign each physical degree of freedom to one solver and account for exchanged reactions across coupled systems. Check conservation against the stated external loads and losses. Certify interval bounds including binary64 error before rejecting a pair. Preserve the pair, time, side and witness across a split or resume. Test endpoints, grazing and intervening impacts without rounding for display. Count candidate pairs, exact tests and rounds through acceptance or exhaustion.

## Promise across scales and unrelated inputs

Test the promise through `@automovie/physics` public exports across unrelated shapes, unit rescalings, coordinate axes and physical regimes, and across unrelated rigs whenever the function reads a rig. Name the tests and what they vary, including dimensional rescaling under [Verification](../verification/SKILL.md).

For each result without a value or each undecided outcome, show why no definite value exists and verify the accompanying finding.
