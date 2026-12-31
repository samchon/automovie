# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.part

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the movement of each piece at the moment a body comes apart, and the mass and both momenta that no piece has. Physics owns this balance. `part` calls [partBody](../../src/internal/parting/partBody.ts), which makes the movement, and [comparePieces](../../src/internal/parting/comparePieces.ts), which holds the balance for `part` and `compare` alike. A difference is told and is spread over no piece. Any number of pieces with any inertia takes the same path.

A tensor is refused only when no rigid body can have it. [isRigidInertia](../../src/internal/rigid-inertia/isRigidInertia.ts) decides this for all of Physics. It makes one semidefinite check, on half the trace less the tensor, because each moment of the tensor is the sum of two principal values of that matrix. It admits a violation up to 256 epsilons of the largest entry, since a turn or a sum rounds the singular tensor of a rod or a flat plate. A tolerance of 0, which the declaration permits, is taken.

Each input is needed for a part of the result:

- The speed and the turning speed of the whole, its centre and the `origin` of a piece give the speed of that piece.
- The mass, the centre and the inertia of the whole and of each piece give both momenta and what no piece has of them.
- The tolerance decides which difference is told.

The law is that of any stiff body that moves as one, and no schedule, scene or shape enters it. The answer is for one moment. Where the pieces come from, when it happens and what pushes them apart are stated by others. A whole with joints that move is outside it, because it has no single turning speed.

The other ways in which something comes apart know more than the movement of a whole, so they do not repeat this calculation. [beginReplaced](../../../kinematics/src/internal/leg-solving/beginReplaced.ts) reads place and speed of a stated frame together, also on a body with moving joints. [loseJoints](../../src/internal/loose-simulation/loseJoints.ts) leaves each link the state that it has. [changeMesh](../../src/internal/loose-simulation/changeMesh.ts) weighs the speeds of the points between which a new one is born. [restOnRoot](../../../kinematics/src/internal/loose-running/restOnRoot.ts) carries points for which nobody states a mass, so there is nothing to balance.

The focused tests for rotated inertia tensors and zero tolerance passed. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each piece is read once, and its movement and its share of the balance are made in that pass. The speed at the centre serves the origin too where both are the same place. Inertia sums stop after a tensor that no body has, and the missing mass is still told. A caller that asks for the balance alone has `compare` and calculates no movement. `src/services/AutoMoviePhysicsBodyParting.test.ts#reads %i pieces once and refuses unrepresentable moments` counts one read for each of 8 and 16 pieces.
- Physical response: Reviewed and applied. The velocity field of a rigid body is a closed form and starts no simulation.
- Coupling: Reviewed and inapplicable. No piece acts on another one at this moment.
- Collision pruning: Reviewed and inapplicable. No pair is tested.
- Continuous clearance: Reviewed and inapplicable. This is one moment.
- Contact and convergence: Reviewed and applied to conservation. Mass, common centre and shifted inertia are compared with the whole within the tolerance. An unlimited tolerance compares nothing.
- Approximation: Reviewed and applied. The formulas are exact up to rounding. The admitted violation follows from the count of rounded operations in turning and shifting a tensor, stated in `isRigidInertia.ts`.
- Total cost: Reviewed and applied. N pieces cost N reads, N decisions about inertia and at most 2 N velocities. A movement and a balance made apart read the pieces 2 N times, which exceeds that bound for any N above 0. The inertia decision reads six entries once and needs no exact integers. No run compares operations or allocations.

`#its pieces go on as their places went, and keep both momenta` and `#a difference to the whole is told and is given to no piece` detect a wrong velocity and a hidden loss. None of these cases has run on this source.

`#rejects non-PSD and triangle-inequality-violating inertia tensors on whole or pieces` refuses tensors that no body has and requires as many reads for a barely impossible one as for a clear one. `#admits a turned rod and a turned plate whose stored tensors are rounded, and refuses a real violation (#8323)` admits violations within the rounding of the entries and refuses one of 1e-6. `#reports missing piece mass independently even when whole or piece inertia fails validation (#8323/Finding 7)` requires the missing mass beside an impossible tensor. `#a tolerance of 0 takes pieces that agree exactly and no others` guards the least tolerance. The rotated rod and plate case and the zero tolerance case passed in the focused run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One moment is asked once, so it is calculated directly and nothing is kept. The momentum of each piece serves both the answer and the balance of momenta. The findings come from the one comparison that `compare` uses. The answer depends on the inputs alone, so an edit and its undo give what a fresh call gives, with the findings in the order of the pieces.

`src/services/AutoMoviePhysicsBodyParting.test.ts#restores velocities, momenta and ordered findings after editing and undoing a piece` compares results and findings with fresh inputs after an edit and its undo and has not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.compare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the mass that no piece has, with a finding for each of mass, common centre and inertia in which the pieces differ from the whole. [comparePieces](../../src/internal/parting/comparePieces.ts) reads the mass, the centre and the inertia of the whole and of each piece, and the tolerance. By the parallel-axis theorem, pieces that agree in all three keep both momenta of the whole however it moves, so no speed is asked for.

[tellReplaced](../../../kinematics/src/internal/leg-solving/tellReplaced.ts) in Kinematics is the consumer. It joins the bodies of any staging that end at a change into one whole, gives those that begin as pieces, and tells each finding. Only without one does it compare the momenta, which it knows from its own sweep.

This is read from the source. The checks of the caller have not run on it, and no independent review exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No speed, momentum or origin is read or made. The caller asked `part` before and used none of the movement that it calculated.
- Physical response: Reviewed and applied. The comparison is a sum over the pieces and starts no simulation.
- Coupling: Reviewed and inapplicable. No piece acts on another one at this moment.
- Collision pruning: Reviewed and inapplicable. No pair is tested.
- Continuous clearance: Reviewed and inapplicable. This is one moment.
- Contact and convergence: Reviewed and applied to conservation. The three comparisons are the conditions under which both momenta are kept, each within the tolerance. An unlimited tolerance compares nothing.
- Approximation: Reviewed and applied. The sums are exact up to rounding. A sum that overflows keeps no limit and is told as a difference.
- Total cost: Reviewed and applied. N pieces cost N reads, N decisions about inertia and no velocity. The control is `part`, which gives the same findings and makes at least N velocities, N momenta and N moments more. It exceeds the bound of 0 from one piece on.

`src/services/AutoMoviePhysicsBodyParting.test.ts#compare tells what part tells of the pieces, reads each once and reads no movement` compares its findings and its value with those of `part` for equal, lighter, shifted and impossible pieces, and counts one read for each piece. Its inputs throw where `origin`, `linear` or `angular` is read. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One change of a staging is compared once, so it is calculated directly and nothing is kept. `part` and `compare` share one comparison, and neither repeats it. The answer depends on the inputs alone, so an edit and its undo give what a fresh call gives, with the findings in the order of the pieces.

`src/services/AutoMoviePhysicsBodyParting.test.ts#compare tells what part tells of the pieces, reads each once and reads no movement` asks for the first pieces again after three edits and compares both answers. The focused case passed.

- satisfied: true
