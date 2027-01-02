# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.part

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`part` forwards the caller's whole-body motion, mass, centre and inertia, its pieces and tolerance to `src/internal/parting/partBody.ts#partBody`, which uses `src/internal/parting/comparePieces.ts#comparePieces` and `src/internal/rigid-inertia/isRigidInertia.ts#isRigidInertia`. It returns each piece's linear speed at its origin, angular speed, momentum and angular momentum, plus residual mass, momentum and angular moment about the whole's centre. A body that part changes no speed: each piece inherits `v + omega x r` and the whole's turning speed. Every value comes from the caller's inputs; no branch names a subject.

Physics owns the balance and validation rules; the caller supplies the before/after states. The operation evaluates one instant and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each piece is read once, producing its movement and balance share in the same pass; the centre speed serves the origin when both coincide; an invalid inertia tensor stops further inertia sums while still reporting missing mass.
- Animation separation: Reviewed and applied. The rigid-body velocity field and parallel-axis sums are closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. All pieces are compared in the caller's world axes at one instant; no piece acts on another and no carrier frame is re-simulated.
- Clearance pruning: Reviewed and inapplicable. No collision pair is checked.
- Continuous clearance: Reviewed and inapplicable. One moment is evaluated.
- Geometric refinement: Reviewed and applied to conservation. Mass, common centre and shifted inertia are compared against the whole within the caller's tolerance; an infinite tolerance compares nothing. A tensor with negative principal moment or violated triangle inequality is refused with 256-epsilon admission for roundoff of a rotated or shifted rod/plate.
- Approximation: Reviewed and applied. Velocity, momentum and inertia formulas are exact up to binary64 rounding; the inertia admission margin is derived from the rounding count and an out-of-margin tensor is refused rather than accepted.
- Total cost: Reviewed and applied. N pieces cost N reads, N inertia decisions and at most 2N velocity constructions; separate movement and balance walks would read pieces 2N times. `compare` skips all velocity work for a balance-only question.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One instant is asked once, so the operation calculates directly and keeps nothing. Each piece's computed momentum serves both its own answer and the balance; findings come from the single comparison shared with `compare`. The result depends only on inputs, so edit and undo reproduce fresh ordered findings, and no cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.compare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`compare` forwards the caller's whole mass, centre and inertia, piece masses/centres/inertias and tolerance to `src/internal/parting/comparePieces.ts#comparePieces`. It returns the mass missing from the pieces (negative when pieces have more) and ordered findings for mass, common centre and inertia differences; no speed, momentum or origin is read. Inputs are entirely the caller's and no branch names a subject.

Physics owns the mass-property comparison shared by `part` and callers that already know piece motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only mass, centre and inertia values and the tolerance are read; no velocity, origin or momentum is computed, and an absent tolerance uses the default `1/1000`.
- Animation separation: Reviewed and applied. The comparison sums piece mass properties and starts no dynamics simulation; no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. All values are supplied in world axes at one moment; no coupling group exists.
- Clearance pruning: Reviewed and inapplicable. No pair is checked.
- Continuous clearance: Reviewed and inapplicable. One moment is evaluated.
- Geometric refinement: Reviewed and applied to conservation. Mass, common centre and parallel-axis-shifted inertia are compared within tolerance; tolerance zero requires exact agreement, and an invalid tensor is refused using the same admission rule as `isRigidInertia`.
- Approximation: Reviewed and applied to inertia admission; otherwise direct arithmetic with binary64 rounding and no fitted model.
- Total cost: Reviewed and applied. One pass over N pieces reads each mass record once; no movement or momentum work is spent, and no list beyond the returned findings is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation holds no state between calls; findings are produced in piece order from the current inputs, and an edit or undo gives the same result as a fresh call. No hierarchy is prepared and no global cache exists.

- satisfied: true
