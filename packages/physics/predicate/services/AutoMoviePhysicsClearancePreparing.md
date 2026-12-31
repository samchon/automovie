# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns what no pose changes about the solids of some links: an enclosing ball for each link, a box tree for each mesh and each ground that is no plane, a convex core for every other solid but a flat ground, and one fault for each link. Physics owns this collision form and its findings. Geometry owns the core, the turn on an exact grid and the test for a triangle's area.

[prepare](../../src/services/AutoMoviePhysicsClearancePreparing.ts) runs [prepareClearanceSelections](../../src/internal/clearance/prepareClearanceSelections.ts) without retention. Every row follows from the solids and the carrier of its link. A carrier that does not stand before its link counts as none and is reported. A negative size, a hull without points, a broken surface and a ground that its rule does not cover are reported in the order of the links, and the solids beside them stay. The branches follow the kind of a solid. None names a subject.

Kinematics prepares rigs, held things and resting obstacles through it, Film prepares camera links in `internal/staged/prepareCameraLinks.ts`, and Physics prepares flights in `free-flight/prepareFlightCase.ts` and loose parts in `loose-simulation/prepareSolids.ts`.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An empty link takes a shared empty row. A tree is built only for a mesh or a ground that is no plane, and a core only for the other solids. The one-shot path creates none of the four retention maps, and for the request at most one table of solids and lists and one of prism forms. `src/services/AutoMoviePhysicsClearancePreparing.test.ts#skips cross-call retention maps on one-shot prepare, bounds selection cache, and joins without re-reading solids` and `#each kind of solid has the form that it needs and no other` detect additional forms and maps.
- Physical response: Reviewed and inapplicable. The result describes shapes at rest. No simulation starts.
- Coupling: Reviewed and inapplicable. No link acts on another.
- Collision pruning: Reviewed and applied. The balls and trees are what later readings use to skip pairs and nodes. The preparation tests no pair itself.
- Continuous clearance: Reviewed and inapplicable. No interval is asked here. The ball includes the turn error of every core, so a proof can use it at any pose.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and applied. The ball contains each solid with its outward rounding, which `#the ball of a link holds every corner of its solids` checks. The prism of a cylinder contains it after rounding, because [encloseCylinder](../../src/internal/clearance/encloseCylinder.ts) widens it by the allowance of [cylinderPad](../../src/internal/clearance/cylinderPad.ts) and [cylinderSpread](../../src/internal/clearance/cylinderSpread.ts) counts the whole excess. A turned mesh keeps its original corners and turn beside the rounded ones, and the boxes of its tree are widened by the error of that rounding.
- Total cost: Reviewed and applied. L links with D different valid lists enclose D lists and build one form for each different solid. A repeated list costs one lookup, one carrier check and four copied numbers. Without the table every one of the L links would build its trees and cores again. The angles and faces of a cylinder's prism depend on its count of sides alone, so [readRoundForm](../../src/internal/clearance/readRoundForm.ts) prepares them once for each count and every cylinder of that count reads them, instead of taking the sines and cosines of all sides again. Peak memory is the result and these two tables.

No case places an upright cylinder so that a flat side of its prism touches a sloped ground or a wall. The time to turn a large mesh is not measured. The cited cases have not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every later reading and proof takes these balls, trees and cores by reference, at any pose. None of them builds a tree again for a link of this result.

Within one request, solids and completed lists are found by identity in one table that dies on return. The carrier check runs before that lookup, so links with one list keep their own faults. A list with a broken solid never enters the table, so each later link reports it again in its place. `src/internal/clearance/prepareClearanceGrounds.test.ts#repaired lists report each new occurrence while carrier faults leave the shape intact` detects a lost or a shared fault.

A caller with one set needs no retention. A caller that replaces solids uses `prepareSelections`. An edit therefore gives a fresh preparation here, and nothing is global. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepareSelections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSelections` returns a function that answers each selection of links as `prepare` does and keeps the forms of valid solids for the next one. Physics owns the forms and their lifetime, which ends with the returned function.

[prepareSelections](../../src/services/AutoMoviePhysicsClearancePreparing.ts) runs [prepareClearanceSelections](../../src/internal/clearance/prepareClearanceSelections.ts) with retention. Solids that the caller calls temporary are built for this one selection and are never kept. Keys are the immutable solids and lists of the caller, so no branch depends on a subject.

Kinematics keeps one function for a playback in `opening-clearance/prepareOpeningClearance.ts`, for a phase of contacts in `mass-movement/preparePhaseContacts.ts`, for a measurement in `motion-measuring/createContext.ts` and for goal pairs in `statement-measuring/prepareGoalPairs.ts`. Physics uses it for changing shapes in [prepareChangingShapes](../../src/internal/clearance/prepareChangingShapes.ts).

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each retention map is created on its first valid entry, so an empty selection and one with only temporary solids create none. A known list needs no visit to its solids, except the check for temporary ones when the caller names any.
- Physical response: Reviewed and inapplicable. The result describes shapes at rest. No simulation starts.
- Coupling: Reviewed and inapplicable. No link acts on another.
- Collision pruning: Reviewed and applied. The kept balls and trees are the ones that readings use to skip pairs. No pair is tested here.
- Continuous clearance: Reviewed and inapplicable. No interval is asked here.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and applied. The kept forms are those that `prepare` builds, with the same outward balls and prisms.
- Total cost: Reviewed and applied. K selections of one valid list build it once and copy four numbers K times, against K builds without retention. At most 1024 solids, 1024 single lists, 256 names of single lists and 256 longer lists are kept, and the least recently used one goes first. `src/services/AutoMoviePhysicsClearancePreparing.test.ts#refreshes a reused list before evicting the least recent selection` and `#selections prepare each immutable shape once and repeat faults in request order` detect a wrong order and a repeated build.

The memory that a long playback keeps at these limits is not measured. The cited cases have not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A selection that repeats an immutable list takes its trees, cores and ball by reference. Each selection still writes its own ball buffer, checks its own carriers and lists its own faults, so one selection cannot change the answer of another.

Lists with a fault or a temporary solid are never kept, so their findings appear in every selection. A replaced list is a new key, and going back to the first one finds its old form while it is still kept. `src/services/AutoMoviePhysicsClearancePreparing.test.ts#restores the original hierarchy after replacing one immutable selection` compares both steps with a fresh preparation.

The maps belong to the returned function, and nothing is global. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`join` puts prepared sets of links behind each other, so that readings and proofs can ask about pairs across them. Physics owns the numbering of the carriers in the joined set.

[join](../../src/services/AutoMoviePhysicsClearancePreparing.ts) runs [joinClearances](../../src/internal/clearance/joinClearances.ts). Each link, fault, ball, tree and core comes from the part at its place. A carrier number moves by the links before its part, and a link that the world carries keeps its mark. Nothing depends on what the parts are.

Compiler joins the bodies of a staging in `internal/staging-compilation/registerPasses.ts`. Kinematics joins units in `staging-reporting/placeUnits.ts`, goal solids in `statement-measuring/prepareSolidReader.ts` and scene solids in `clearance-measuring/prepareSolids.ts`. Physics joins loose parts with their surroundings in `loose-simulation/prepareSolids.ts`.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One part, or one populated part among empty ones, is returned as it is, without an allocation. No solid is read in any case.
- Physical response: Reviewed and inapplicable. Rows are put behind each other. No simulation starts.
- Coupling: Reviewed and inapplicable. No link acts on another.
- Collision pruning: Reviewed and inapplicable. The balls and trees of the parts stay valid, and no pair is tested here.
- Continuous clearance: Reviewed and inapplicable. No interval is asked here.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and inapplicable. Every number is copied. `src/services/AutoMoviePhysicsClearancePreparing.test.ts#bodies that were prepared apart are joined to the bit as if they had been prepared together` detects a difference.
- Total cost: Reviewed and applied. For L links the join allocates four lists of L rows and one buffer of 4L numbers, and copies a link record only where its carrier number moves. Preparing the joined set anew would build every tree and core again. `#skips cross-call retention maps on one-shot prepare, bounds selection cache, and joins without re-reading solids` detects a read of a solid.

No case joins one populated part with empty neighbours. The cited cases have not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The trees, cores and solid lists of the joined set are those of the parts. The [grounds of a proof](../../src/internal/clearance/prepareClearanceGrounds.ts) find their forms by the same lists, so joined links need no new form. The grounds read the joined carriers anew for each set, so no number of an earlier set is used.

Replacing one part leaves the others as they are. `src/services/AutoMoviePhysicsClearancePreparing.test.ts#joining an edited part and restoring it agrees with fresh combined preparation` compares the edit and its undo with a fresh preparation, including the faults. The operation keeps nothing after it returns, and nothing is global. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true
