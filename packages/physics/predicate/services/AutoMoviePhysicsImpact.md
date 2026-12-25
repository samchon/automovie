# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/impact/resolveImpact.ts` and its helpers read bodies, links, joints, touches, pushes and joins. They know no action and no kind of body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

RBDL, Featherstone, Smith et al. 2012, Anitescu and Potra 1997 and others are cited, but the budgets `ROUNDS = 10` (`resolveRounds.ts:12`), `STEPS = 10` (`pushTogether.ts:9`, `solveTouch.ts:7`) and the 1 kg of an unknown body (`prepareImpactBody.ts:97`) are not derived from a work, and what a spent `STEPS` budget returns is not stated. Repair: state origin and result for each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache or mutable state. The same request gives the same result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`resolveRounds.ts` tells a remaining approach, but `pushTogether.ts:9` and `solveTouch.ts:7` stop after 10 steps and return the pushes as they are, with no finding about convergence. Repair: tell the remaining error when the steps are used up.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsImpact.test.ts:385-396` rescales size and mass and other cases vary bodies and axes, but no case reaches the `undecided` outcome of the round budget. Repair: add one and verify its finding. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.respond

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/impact/readResponse.ts` and `src/internal/loose-simulation/readLooseRule.ts` read two declared materials.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`LEAST = 1/32` (`readDampingRatio.ts:4`) and the guessed friction `1/2` (`readLooseRule.ts:19-22`) come from no work. Repair: cite them or take them from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. A pair is read the same in either order, and a conflict is told (`readResponse.ts:62-65`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`readDampingRatio.ts:4` raises a lower restitution to 1/32 without a finding, and two layers over each other give `pressed: null` untold (`readResponse.ts:70-71`). The guesses at `readLooseRule.ts:19-22` are told. Repair: tell the other two.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/impact/readResponse.test.ts` and the service cases do not rescale the material units. Repair: add a dimensional rescaling through `respond`. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.weigh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/services/AutoMoviePhysicsImpact.ts:330-334` returns the stated mass or that of the solids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The fallback is the uncited water and ball assumption (`assumeLinkMass.ts:10`, `assumeMass.ts:12`). Repair: cite it or take a density from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of the link's mass and solids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`AutoMoviePhysicsImpact.ts:333` assumes a mass when none is stated and returns it bare, with no finding. Repair: return the assumption as a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No test calls this export. Repair: add one over unrelated solids and units. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
