# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` forwards the caller's bodies/links/freedoms, touches, joins and pushes at one second to `src/internal/impact/resolveImpact.ts#resolveImpact`. It returns velocities after the impact per body, touch impulses/slip/kind/effective mass/duration, per-join push rows and energy lost, with findings for assumed masses, conflicting joins, non-approaching touches and unresolved rounds. Inputs are all caller-supplied; no branch names a subject.

Physics owns the simultaneous impact and friction solve; the operation evaluates one second's constraint response, not animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only approaching touches with an active response enter the coupled rows; a side that does not answer or a pair without response passes without an unknown, fixed roots and stiff joins are excluded, and conflicting joins report the first conflict while the rest solve. Bodies with prescribed departures are handled directly.
- Animation separation: Reviewed and applied. The solve is an instantaneous momentum/impulse projection at the caller's supplied state; no dynamics simulation steps time, no authored pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Bodies/links connect through caller-supplied joins and touch rows into coupled groups; each independent body is a group of one, and a group contains only links connected by touches/joins that can answer. No carrier motion is re-simulated; all positions/origins come from the supplied state.
- Clearance pruning: Reviewed and inapplicable. Touch points/normals are supplied by the caller; no broadphase boxes or winding queries are run.
- Continuous clearance: Reviewed and inapplicable. One instant is resolved; touch duration is a compliance characteristic rather than a swept collision proof.
- Geometric refinement: Reviewed and applied. The coupled solve runs simultaneous approaching touches in rounds, at most ten; any approach still remaining after the round cap is stopped without reboot and reported via findings. Mass matrix factorization is exact for the assembled system; unresolved rank/conflict cases are reported rather than guessed.
- Approximation: Reviewed and applied. Contact compliance/duration and pressed contact patches are evaluated by supplied material data; rebound uses the stated coefficient or the material law so no energy is created beyond stated inputs, and energy loss is reported signed. Unknown masses are assumed with explicit findings.
- Total cost: Reviewed and applied. One assembly and factorization per coupled group with up to ten rounds; work grows with freedoms and the cube of coupled touches as documented. Touch rows without approach or active responder are filtered before assembly; friction solve and matrix factorization reuse row data across rounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One impact request owns its assembled matrices, contact rows and scratch, all released on return; no state survives to another second. The matrix of a body is assembled/factored once per request and reused across rounds. The result depends only on supplied inputs, so replaying the same second reproduces the same answer and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.respond

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`respond` forwards the caller's two material declarations and optional friction/rebound overrides to `src/internal/impact/readResponse.ts#readResponse`. It returns the resolved friction, sliding friction, restitution, stated flag, compliance and optional pressed response, with warnings for assumed values. Inputs are caller materials/overrides and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Author-stated values take precedence, then material combination rules; missing numbers take documented defaults and emit warnings once per omitted input. No touch geometry is evaluated here.
- Animation separation: Reviewed and applied. Material lookup only; no dynamics simulation, pose override or mutation of supplied curves/timings/attachments occurs.
- Relative-frame coupling: Reviewed and inapplicable. One material-pair record is computed with no coupled group.
- Clearance pruning: Reviewed and inapplicable. No spatial query exists.
- Continuous clearance: Reviewed and inapplicable. No interval clearance is asserted.
- Geometric refinement: Reviewed and inapplicable. No iterative solve runs.
- Approximation: Reviewed and applied to material defaults. Author overrides count first, then material law, then declared mean/default; every assumed value is flagged by warning, and sliding friction is kept no higher than holding friction.
- Total cost: Reviewed and applied. Constant material-record reads and arithmetic, no allocation beyond returned response/findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads only the supplied pair and keeps nothing; edit/undo gives a fresh response and findings. No cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`weigh` returns the caller link's stated mass when present, otherwise `src/internal/influence/assumeLinkMass.ts#assumeLinkMass(link.solids)`. It produces a rig mass record in the link's own axes for impact/solver use; a link with no mass and no solid has zero mass. All inputs come from the link and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A stated mass returns immediately; an unstated mass reads solids once through the assumption law, and links with no solids take the zero-mass path without geometry.
- Animation separation: Reviewed and applied. Static mass retrieval/assumption only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One link mass record is produced with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No collision pair or winding query exists.
- Continuous clearance: Reviewed and inapplicable. Mass is a static property.
- Geometric refinement: Reviewed and inapplicable. No iterative solver runs.
- Approximation: Reviewed and applied by declared mass-assumption law: unstated mass equals water density times solid volume, or one kilogram when solids bound no volume, with even-ball inertia; callers are expected to report that assumption. This path introduces that documented approximation and no unstated interpolation.
- Total cost: Reviewed and applied. Stated mass is O(1); unstated mass reads each solid once in one pass, matching `AutoMoviePhysicsMassAssuming.assume` without duplicate volume/reach scans.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct computation reads only the link; nothing is retained between calls and no cache exists. A stated or edited link mass is observed on the next call.

- satisfied: true
