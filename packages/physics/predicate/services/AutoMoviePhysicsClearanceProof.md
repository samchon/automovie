# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prove` tells for each pair whether it keeps its gap over a whole time or over whole ranges of joints, where it does not, and what stays open. Physics owns the bound of the motion of surfaces, the division of the domain and the verdict. The caller owns the poses and the bounds of its own motion through `place`, `vary`, `bend`, `empty`, `closed`, `close` and `shapes`. Geometry owns the separation at one pose.

[prove](../../src/services/AutoMoviePhysicsClearanceProof.ts) calls [proveClearance](../../src/internal/clearance/proveClearance.ts). It reports wrong links, ranges, slacks and resolutions with their place, decides which pairs have a distance and a passage test, and gives the rest to [proveOverTime](../../src/internal/clearance/proveOverTime.ts) for one parameter or to [proveOverBox](../../src/internal/clearance/proveOverBox.ts) for several parameters and for closed loops over the whole domain. Both read a pose through [readClearanceEnd](../../src/internal/clearance/readClearanceEnd.ts). No branch names a subject.

Unrelated callers use the same proof: joint ranges of a rig with closed loops in Kinematics `rig-asking/proveGroup.ts`, a sweep between two solved poses in `pose-solve/searchPose.ts`, staged movements in `clearance-measuring/provePlaced.ts`, openings in `opening-clearance/prepareOpeningClearance.ts`, and measured sweeps in Physics `inspection/measureSweep.ts`.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

For a rigid hull with certified projections on both sides, `src/internal/clearance/proveOverTime.ts` saves the two endpoint widths already computed for each of the two distinct witness directions. A finite bound K on the acceleration in the common carrier permits `src/internal/clearance/hullsStayApart.ts` to combine them: the straight way between the two end places is within K h² / 8 of the real one over a span h. Each projected difference along the straight ways is affine, so the chord between the two minimum widths bounds the width from below. The routine increases the required gap by both projection allowances and that sag and rounds the interval of possible overlap outward. Only an empty intersection excludes the whole span. A missing bound supplies no such certificate.

Where the widths settle nothing for two parts that are made of meshes alone, and the reading at the start shows them apart, `src/internal/clearance/surfacePairStaysApart.ts` tries the same straight ways on the triangles. Surfaces that are apart can first come together only at a vertex-face or an edge-edge pair. Their difference is affine in the time and in each barycentric coordinate, so `src/internal/clearance/simplicesStayApart.ts` rejects a box of these parameters by its corners and halves only the parameter that moves the difference most. The nodes of both trees are pruned by the boxes they sweep, the gap is widened by the sag, the spread and turn errors of both surfaces and the rounding of the placed corners, and a shared budget of boxes bounds the work. A spent budget, a parameter with no number between its ends and a place of the domain within the required distance prove nothing, and the walk goes on as before. No pose between the ends of a span is placed by either proof.

[turnHull](../../src/internal/clearance/turnHull.ts) turns the corners of a hull into the link of the other side once for each held pose, hull, own link and anchor link. Links that share their solids share the hull, and their own link keeps their corners apart. Every direction and pair that `boundPairWidth` reads at that pose projects the same turned corners. The store is keyed weakly by the pose buffer and belongs to one walk, so it keeps no corner of a released pose.

Two reusable pairs of numbers hold the widths. If the witnesses leave time in common, the routine selects at most one face direction per side and one cross of edge directions. Selection scans the prepared faces and edges. Each extra direction asks `src/internal/clearance/boundPairWidth.ts` for both signs together at both ends. It never constructs the Cartesian product of the edges. An unresolved span still follows the original subdivision and breach ordering. The independent crossing controls below predate this extension. No execution or measured pose savings are claimed for it.

- Requested work: Reviewed and applied. A budget below one pose, or a request without a testable pair, returns before any shape, workspace or pose is made. `bend` is asked only when the travel bound leaves a pair open, and once for all pairs of a span. With `first` the walk ends at the first admitted breach. `src/services/AutoMoviePhysicsClearanceProof.test.ts#honors exact pose budgets for most = 1, 2, 3, coincident endpoints, and unresolved hidden crossings` and `src/internal/clearance/proveOverTime.test.ts#defers bend allocation on zero-budget and travel-certified walking spans while catching curved hidden breaches at N and 2N` detect additional work.
- Physical response: Reviewed and applied. Every pose is prescribed by the caller, so nothing responds and no simulation starts.
- Coupling: Reviewed and inapplicable. Pairs are proven apart from each other. A closed loop only removes poses that the caller's mechanism cannot take.
- Collision pruning: Reviewed and applied. A pair whose balls stay apart by the gap and the travel needs no narrowphase. [sweptApart](../../src/internal/clearance/sweptApart.ts) separates two swept links along a fixed direction before the narrowphase. Every skip compares an outward lower bound with the cutoff. `src/internal/clearance/proveClearance.test.ts#swept apart candidates reduce narrow calls only beyond the ball check` detects a skip that is missing or too wide.
- Continuous clearance: Reviewed and applied. With the excesses a and b at both ends and the travel L of both surfaces, no pose of the span lies below (a + b − L) / 2. Two parts that slide past each other get a second bound from the width along one direction less the sag of a bounded acceleration. A box is bounded from its centre by the greater half of each parameter. All sums and halves are rounded outward. [boundPairWidth](../../src/internal/clearance/boundPairWidth.ts) adds the turn error of a core to its radius over a ground as well, and [boundAxisGap](../../src/internal/clearance/boundAxisGap.ts) takes each extent outward from the position and the corner before they were added. `src/services/AutoMoviePhysicsClearanceProof.test.ts#a grain that flies through a thin plate is found at its second` and `src/internal/clearance/boundAxisGap.test.ts#a crossing away from both ends and the middle is still found` detect a breach that is lost between samples.
- Contact and convergence: Reviewed and applied. Halving ends when a span is clear within the slack, when its breach is located to the resolution and the slack, or when the poses are used up. What is left then is `undecided` or an open span with the least bound of negative infinity, never `clear`. A missing or infinite bound of the motion gives `untested`. A loop counts as closed within a tenth of the slack, and a breach must exceed the slack by that tenth.
- Approximation: Reviewed and applied. Prisms and affine enclosures count their whole excess. An uncertified distance widens by its error on both sides before the verdict. An open surface whose passage the slack cannot exclude is `untested`. A depth in a surface of triangles may be greater than the shortest way out, and the contract says that such a gap can end undecided.
- Total cost: Reviewed and applied. The walk places at most `most` poses, and all pairs share them. A pair that stays far is proven from two poses, whatever the time between them. Sampling at the resolution r over a time T places T / r poses and still proves nothing between them. Near a contact the poses grow with the logarithm of the width over the slack. A span at the resolution that waits for the others keeps its travels, and on its return it asks neither `vary` nor `bend` again unless a deeper place was found meanwhile. A box that waits is not placed or measured a second time.

Equal rows share one walk since this revision, so R equal rows over V visited poses cost at most V narrowphase readings instead of R × V. `proveClearance` finds them with one key for each testable pair. Two relations of a rig can name the same pair with the same gap, and each still gets its own answer.

These cases are missing: equal rows with a counted narrowphase, the calls of `vary` and `bend` for spans that wait at the resolution, a waiting box that is placed twice, a turned capsule or hull over a flat ground near and far from the origin, and an upright cylinder whose flat prism side touches a sloped ground or a wall. The bound of a turned box is looser by the turn allowance, about 10⁻¹⁴ of its size. Wall time over a whole film is not measured. The cited cases have not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prove` takes the trees, cores and balls of the prepared bodies by reference and builds no tree. It prepares each link's form for the slack once before the first pose, in grounds that die on return. Repeated proofs over the same solids use `prepare`, which keeps these forms.

Within the walk, neighbouring spans share the pose and the reading at their common end. [preparePartBounds](../../src/internal/clearance/preparePartBounds.ts) works out the motion of one part once for a span, however many pairs share it, and each axis of a box uses the same table of parts. A second look for the deepest place of each breach goes on from the spans at which the first walk stopped. A pair without any motion or change of place takes its second reading from the first.

A closed pose that `close` returns is copied, because the caller may reuse its buffer. A waiting box keeps only the parameter across which it will be halved. The answers hold no reference to a buffer that a later pose writes.

Nothing is kept between two calls, and nothing is global, so an edit and its undo are proven anew. `src/services/AutoMoviePhysicsClearanceProof.test.ts#bounds moving affine capsule enclosures after path edits and undo` and `src/internal/clearance/proveOverTime.test.ts#ordered sphere proofs keep every companion and the last logical pose on edits and undo` compare these answers. Neither has been run on this source, and independent review is outstanding.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns a function that takes one set of links after another and answers each question as `prove` does. Physics owns the forms that it keeps between the proofs and the buffers of each walk.

[prepare](../../src/services/AutoMoviePhysicsClearanceProof.ts) holds one [prepareClearanceGrounds](../../src/internal/clearance/prepareClearanceGrounds.ts) and calls the same [proveClearance](../../src/internal/clearance/proveClearance.ts). A kept form is found by the list of solids and the slack, never by a name. A question that is asked while another one over the same set is open gets grounds of its own.

Kinematics keeps one for the units of a report in `staging-reporting/prepareShapes.ts` and one for a playback in `opening-clearance/prepareOpeningClearance.ts`.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Taking a set reads the carrier of each link and nothing else. A form is prepared when a proof first asks for its link, and the workspace when a proof first walks. A proof without a budget or a testable pair asks for neither. `src/internal/clearance/prepareClearanceGrounds.test.ts#real selections read each list once and prepare each slack once across links and intervals` detects additional preparations.
- Physical response: Reviewed and applied. The poses are prescribed, so no simulation starts.
- Coupling: Reviewed and inapplicable. No bodies are solved together.
- Collision pruning: Reviewed and applied. Kept hulls, balls and symmetry axes serve the same tests as in a single proof, with the same bounds.
- Continuous clearance: Reviewed and applied. Every question runs the walk of `prove`, so its bounds hold here without a change.
- Contact and convergence: Reviewed and applied. The slack, the resolution, the budget and the reports of what stays open are those of `prove`.
- Approximation: Reviewed and applied. Only a cylinder has a prism that depends on the slack. Its form is kept for each slack apart, so a finer proof never reads a coarser prism.
- Total cost: Reviewed and applied. K questions over D lists of solids at one slack prepare at most D forms, against K × D with single proofs. A list without a cylinder is prepared once for all slacks. A further slack copies only its solid records where convex solids need their own overlap history. At most 64 slacks and 512 lists for each are kept, and the least recently used goes first. The workspace is built anew only when a core exceeds its capacity.

The memory at these limits and the time to retire a slack among many overlaps are not measured. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Links of different sets that share a list of solids share its form, whatever carries them. The prisms of cylinders with one count of sides read one table of angles and faces that the preparation holds. Whether the turn of a link leaves its solids where they are depends on the link, so that answer is kept for each link of a set. The carriers are read anew for each set.

A retired slack removes its solids from both sides of every kept overlap and releases the rings and walls of its grounds. No kept entry holds a distance, a pose or a finding, so a proof after an edit reads only its own poses. Changing shapes are resolved for one proof and are not kept here.

`src/internal/clearance/prepareClearanceGrounds.test.ts#the order in which pairs and slacks are proven over the same solids changes no answer`, `#retiring %i proof slacks releases their solids even after a larger workspace is needed` and `src/services/AutoMoviePhysicsClearanceProof.test.ts#reuses grounds and workspace across prepare() calls, isolates re-entrant proofs, and keeps static common-ancestor cancellation under shapes` detect an answer that depends on earlier questions, a retained solid and a shared buffer. They have not been run on this source, and independent review is outstanding.

Everything belongs to the returned function, and nothing is global.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.proveOpeningPieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proveOpeningPieces` returns the blocked and the undecided pieces of a time for each pair, and the least clearance of what is proven clear. Physics owns the refinement over falling slacks and the order of the pieces. The caller owns the poses, the slacks and the budget. Kinematics filters by duration and decides whether an opening is passed.

[proveOpeningPieces](../../src/services/AutoMoviePhysicsClearanceProof.ts) runs [the refinement](../../src/internal/clearance/proveOpeningPieces.ts) over the prepared proof that the caller gives. Every piece carries the number of its pair. The time is half open, so the pose at its end bounds the motion but is no witness.

`minimumLowerBound` speaks only of what is proven clear. It is negative infinity where the request, a slack or a budget was refused, and its contract now says so. Kinematics `opening-clearance/prepareOpeningClearance.ts` passes it on beside the undecided pieces.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No pair needs no proof. A slack that is not above 0, or one that makes the gap overflow, is told before a budget is asked. The refinement ends when nothing is open, so finer slacks are not read. `src/internal/clearance/proveOpeningPieces.test.ts#returns clear lower bound, budget undecided brackets, unsupported isolation, and empty fast-path` and `#guards invalid budgets/inputs with zero ask calls and reuses askPairs without aliasing across N=8 and 2N=16` detect additional proofs.
- Physical response: Reviewed and applied. The poses are prescribed, so no simulation starts.
- Coupling: Reviewed and inapplicable. No bodies are solved together.
- Collision pruning: Reviewed and applied. A coarse proof removes the clear part of the time, and only the open brackets reach the next slack. The tests within a proof are those of `prove`.
- Continuous clearance: Reviewed and applied. Each proof asks for the gap and one slack, rounded up, and a clear part counts with that sum less the slack, rounded down. What lies between the told spans is therefore proven, not sampled. `#proves the requested gap from both ends and detects either hidden approach` detects a lost approach.
- Contact and convergence: Reviewed and applied. [proveOverTime](../../src/internal/clearance/proveOverTime.ts) bounds the whole span before [proveOpeningPieces](../../src/internal/clearance/proveOpeningPieces.ts) publishes a continuous breach. An upper bound equal to the gap needs a strict comparison valid throughout the span. Only certified interiors of the same pair that meet exactly can join across passes. An admitted witness alone blocks its own instant. The unproved remainder stays undecided with its cause, including a budget or support failure. `#keeps a budget witness at its pose without blocking the unproved remainder` checks this.
- Approximation: Reviewed and applied. The slacks only widen what is asked. No answer of a coarse slack is taken where it did not decide.
- Total cost: Reviewed and applied. All pairs of one interval share one proof and its poses. With K pairs over the same open bracket the control that asks each pair apart places K times as many poses. `#coarse-to-fine slacks reduce poses vs fine-only control and pair batching shares poses at N=8 and 2N=16` compares both controls.

The prior round failed three checks that required zero unresolved intervals at transitions. [The crossing contract](https://github.com/samchon/automovie/issues/8813) uses both ends of each bracket. [The opening tests](../../src/internal/clearance/proveOpeningPieces.test.ts) now check the analytic and placed distances on both sides of each transition and account for every unresolved span. The outer endpoints bound possible interruption. Only the inner interval certifies continuous interruption. The revised cases, their pose counts and independent review remain unverified. The number of poses over real doors is unmeasured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The proof comes prepared from the caller, so no interval prepares a solid again. The table of open brackets lives for one slack and the next. Intervals that follow each other with the same ordered pairs reuse one request list, and a list that was given to a proof is never written again.

A new slack changes the threshold and gets new lists. Every answer is brought back to the number of its original pair. Another call starts with an empty table and its own end, so an edit and its undo are refined anew. `src/internal/clearance/proveOpeningPieces.test.ts#reuses a pair request across %i repeated marginal openings` detects a list that is built again or shared wrongly. It has not been run on this source, and independent review is outstanding.

Nothing is global.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IShapes.solids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solids` tells the solids of a link at one point of the domain, or `null` where the link keeps its prepared ones. The caller owns the shapes. Physics owns when they are asked, how they are prepared and what a fault of them does to a pair.

[prepareChangingShapes](../../src/internal/clearance/prepareChangingShapes.ts) is the only reader. It serves both walks through `resolvePair`, `travelOf` and `boxTravelOf`. It decides the fault of a pair from the solids that are active on both sides, so a replacement can make a resting pair testable and an open surface can make it untested. Kinematics gives the changing forms of any rig through `staged-motion/prepareFormShapes.ts`. No branch names a shape or a subject.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback runs only for a link of a testable solid pair, at a pose that the walk placed, and for a common carrier after its change was proven zero. Measured pairs, a spent budget and a request without `shapes` never call it. The tables for replacements are created on the first replacement.
- Physical response: Reviewed and inapplicable. The caller prescribes the shapes. No simulation starts.
- Coupling: Reviewed and inapplicable. No link acts on another.
- Collision pruning: Reviewed and applied. A replacement brings its own ball and hull, and every test uses these. Common motion cancels only where both links keep their shape and neither is a ground of the world.
- Continuous clearance: Reviewed and applied. The solids hold at the placed poses only. `change` bounds the surface between them, and both are added outward.
- Contact and convergence: Reviewed and applied. A broken, empty or unsupported replacement makes the pair `untested` with its reason and a finding for the link. It is never clear. `src/internal/clearance/proveClearance.test.ts#refuses empty, broken and unsupported changing solids while keeping valid pairs` checks this in both walks.
- Approximation: Reviewed and applied. A replacement gets the same outward ball, tree, core and prism as a prepared link.
- Total cost: Reviewed and applied. For L links and V placed poses the callback runs at most L × (V + 1) times, whatever the number of pairs. The one more is the start of the domain, which a carrier check reads, and a walk that places that start does not read it again. D different lists are prepared D times. Without these tables P pairs would ask 2P times at each pose.

A caller that returns a new list for every pose keeps each of them until the proof returns, so the memory grows with the placed poses. The kept answers of a pose go with the pose. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A list that is the prepared one of its link counts as no change. Any other list is prepared once for the proof and shared between links, each with its own number and its own finding. Its cylinders read the angles and faces of their count of sides from one table of the proof. The active pair of two lists is kept up to 256 combinations for each pair, and further ones are worked out again with the same result.

The kept link answers stand with their pose and carry a mark of their proof, so another proof over the same pose object cannot take them. Lists, answers and faults end with the proof, and nothing is global. `src/internal/clearance/readClearanceEnd.test.ts#ordered dynamic proofs resolve both ends once per link after an edit and undo` and `src/internal/clearance/prepareClearanceGrounds.test.ts#prepareChangingShapes caches static and repeated dynamic pairs across 32 poses at N=%i with exact edit parity` compare edits with fresh proofs. They have not been run on this source, and independent review is outstanding.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IShapes.change

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`change` bounds how far any surface point of a link travels in the link's own frame over a span or a box. The caller owns the bound, since only the caller knows the shapes between two poses. Physics owns how it enters the travel of a pair.

[prepareChangingShapes](../../src/internal/clearance/prepareChangingShapes.ts) is the only reader. It adds the bound outward to the travel that [boundPartTravel](../../src/internal/clearance/boundPartTravel.ts) finds for the rigid motion. Kinematics works it out for any rig form from the total variation of its control in `staged-motion/prepareFormShapes.ts`. No branch names a shape or a subject.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback runs only for a link whose travel or common carrier the walk needs. One point asks nothing. Measured pairs, a spent budget and a request without `shapes` never call it.
- Physical response: Reviewed and inapplicable. The caller prescribes the shapes. No simulation starts.
- Coupling: Reviewed and inapplicable. No link acts on another.
- Collision pruning: Reviewed and applied. A change of 0 over the whole domain lets common motion cancel and the straight bounds count. Any other change turns both off.
- Continuous clearance: Reviewed and applied. The bound covers the whole span and is added with the rigid travel upward. While a shape changes, the turn of a round part counts in full, and its lever arm grows by the change. In a box every orthant around the centre is asked, so a change that only shows in a mixed corner counts.
- Contact and convergence: Reviewed and applied. A negative bound is a missing one and gives `untested`. An infinite bound settles nothing, so the span is halved down to the resolution and then told.
- Approximation: Reviewed and applied. The bound is taken as the caller gives it and is never estimated from the shapes at both ends.
- Total cost: Reviewed and applied. In time K questions about one link and span cost one call, and a change of 0 over the whole time answers every part of it. In a box with at most four varying parameters a link costs at most 16 calls for the box and two for each parameter alone, whatever the number of pairs and carriers. With more parameters the whole box is asked once. Before this revision each pair asked for the whole box again.

A case that counts the calls in a box with several pairs of one link is missing. No production caller gives changing shapes over several parameters yet. Independent review is outstanding, and nothing has been run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The change over the whole domain is kept for each link that a carrier check reads, and both walks use it. In time each link keeps its latest span as two numbers and the bound, so a buffer that the caller writes again cannot make a wrong match. A change of 0 over the whole time is not replaced by a part of it.

In a box the bounds are kept by link and by varying parameters until the next centre. Every orthant contains the centre, so a bound of 0 in all of them proves a constant shape over the box. The straight bound therefore uses the answer that the travel already has.

These records belong to one proof, and nothing is global. A changed provider or an undo starts with new records. No written case compares these records with a fresh provider after an edit in a box. Independent review is outstanding, and nothing has been run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IOpeningPiecesProps.most

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`most` gives the greatest number of poses for one interval of an opening. The caller owns that limit, and Physics owns what happens when it is spent. Without the callback an interval gets four poses for each step of the resolution and 1024 more.

[The refinement](../../src/internal/clearance/proveOpeningPieces.ts) is the only reader. It passes the number to `prove` as `most` and counts the poses that were placed to name the reason of an open piece. The limit holds for any interval and depends on no subject. Kinematics leaves it out in `opening-clearance/prepareOpeningClearance.ts` and takes the default.

This judgement follows from the source. No test, consumer check or independent review has covered the current revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback runs once for each interval that is reached with a usable slack and gap. No pair, a refused slack and a request without the callback cost no call.
- Physical response: Reviewed and inapplicable. A limit of poses starts no simulation.
- Coupling: Reviewed and inapplicable. No bodies are solved together.
- Collision pruning: Reviewed and inapplicable. The limit skips no pair. It ends the search and says so.
- Continuous clearance: Reviewed and applied. A spent limit leaves the unproven time undecided and never makes it clear.
- Contact and convergence: Reviewed and applied. A number below 1 or with a fraction is refused before a proof starts, with the reason `budget` for each pair. `Infinity` is admitted, and halving then ends at the resolution and the slack. `src/internal/clearance/proveOpeningPieces.test.ts#rejects fractional pose budgets before starting an interval proof` detects a proof with a refused limit.
- Approximation: Reviewed and inapplicable. The limit is a whole number and enters no distance.
- Total cost: Reviewed and applied. One call serves all K pairs of an interval, against K calls when each pair asks. The proof places no more poses than the limit, because both walks check it before every pose that they count.

A case that counts the calls on the path of a refused slack is missing. The cited case has not been run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The answer of the callback holds for one interval at one slack, so a direct call is right and nothing is prepared or kept. The refinement hands over the interval that it already has. The count of poses starts at zero for each interval, so one interval cannot spend the limit of another.

A changed callback takes effect at its next call, and an undo gives the first pieces again, because nothing of the limit is stored. Nothing is global. `src/internal/clearance/proveOpeningPieces.test.ts#keeps a proven interruption separate from its unfinished neighbor at the pose cap` checks that a spent limit keeps what was proven. It has not been run on this source, and independent review is outstanding.

- satisfied: true
