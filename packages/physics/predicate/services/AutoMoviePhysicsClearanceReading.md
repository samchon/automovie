# src/services/AutoMoviePhysicsClearanceReading.ts#AutoMoviePhysicsClearanceReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` forwards the caller's prepared bodies, ordered pairs, link places and optional near cutoff to `src/internal/clearance/readClearances.ts#readClearances`. It returns one reading per ordered pair with signed distance, near/far bounds, optional residual and exact projection, exactness flag, nearest points and normal, or null with a finding for a missing or unsupported pair. Physics owns pair rules and whole-link distance; Geometry supplies core separation, triangle projection and exact gap comparison. All inputs come from the caller; no branch names a subject.

The operation evaluates one supplied pose and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A request without a usable pair returns before constructing a reader. With a cutoff, ball probes run before gathering link geometry, so a close pair beside many far meshes reads none of the far meshes. Without a cutoff every usable pair is read in full as requested.
- Animation separation: Reviewed and applied. The caller supplies places; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Pairs are read from one caller-supplied pose in declared order; no carrier frame is simulated and pairs do not react on each other.
- Clearance pruning: Reviewed and applied. For P usable pairs only M passing the outward ball cutoff pay narrowphase; a pair is skipped only when the outward lower bound of its balls exceeds the cutoff. Distinct solid lists among needed links are gathered once per read. Winding is evaluated only for closed-solid containment.
- Continuous clearance: Reviewed and inapplicable. One pose is asked; interval proofs belong to `AutoMoviePhysicsClearanceProof.prove`.
- Geometric refinement: Reviewed and applied. Surface searches use bounded refinement and report an undecided warning when tolerance is not reached; a certified projection preserves the sign where both witnesses round to one point. No exhausted search is reported clear.
- Approximation: Reviewed and applied. `near` and `far` enclose the true signed clearance with outward rounding; `exact` is true only within cylinder prism excess and rounding allowance. Containment and ground-of-heights verdicts subtract their rounding allowance, surface-tree balls include rounding margin, and a corner within rounding of a rim keeps both signs.
- Total cost: Reviewed and applied. The request decides P faults and gathers each distinct needed solid list once. Preparing M rows uses one provisional record per row whose vectors become final witnesses; with a cutoff, a fully far batch builds no link sets, no readers and no workspace. A single convex pair is resolved without spread or enclosure, while compound links only search competing witnesses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pose justifies a direct reading: prepared trees and cores are taken by reference, one workspace is built for rows that need it and released on return, and no reading, pose or finding is retained after return. Equal rows in one direct request are searched independently; callers with repeated rows or poses use `AutoMoviePhysicsClearance.prepare`, which shares them. A reading keeps its immutable projection and computes residual bounds on demand. No global cache exists.

- satisfied: true
