# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prove

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is a lower bound on the distance of two placed surfaces and whether a piece of one lies in the other. Physics owns it because contact and clearance consume it. `prove` calls [proveGap](../../src/internal/surface-gap/proveGap.ts), which reads only `a`, `b` and `least`. `null` means that nothing is known, and the caller asks `AutoMoviePhysicsSurfaceCrossing`. Boxes, balls, open sheets, bent surfaces and flat frames take the same path, and no branch names a subject.

Four Render callers with different pairs use it: [observePersistentLayerCollisions](../../../render/src/internal/collision-inspection/observePersistentLayerCollisions.ts) for a drawn layer, [readAssemblyContacts](../../../render/src/internal/collision-inspection/readAssemblyContacts.ts) for the parts of a model as built, [prepareMovedOverlaps](../../../render/src/internal/collision-inspection/prepareMovedOverlaps.ts) for them at the ends of its joints and [isPairApartAt](../../../render/src/internal/inspection-identity/isPairApartAt.ts) for an instant of a motion. Each takes `null` for undecided.

The focused Render cases covered assembly contacts, joint ends and a placed scene with and without a persistent world. Full consumer checks and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A surface without triangles gives an infinite gap at once. Boxes that part read no vertex. `src/services/AutoMoviePhysicsSurfaceGap.test.ts#reads no vertex of surfaces whose boxes keep apart` counts zero reads. For triangles whose boxes overlap, [prepareTriangleGap](../../src/internal/surface-gap/prepareTriangleGap.ts) asks Geometry whether they cross and not where. The first edge that goes through ends that question and the walk of both trees, and no exact share is worked out.
- Physical response: Reviewed and inapplicable. A static distance starts no simulation.
- Coupling: Reviewed and inapplicable. One pair is one question.
- Collision pruning: Reviewed and applied. [measureSurfaceGap](../../src/internal/surface-gap/measureSurfaceGap.ts) descends both trees and skips a node pair only when its outward world boxes are farther apart than the wanted or the best gap. A pair of triangles reaches the feature test only when its own boxes come within `least` and the errors too.
- Continuous clearance: Reviewed and inapplicable. This is one moment.
- Contact and convergence: Reviewed and applied. There are no rounds. A pair without a certified gap stays undecided.
- Approximation: Reviewed and applied. Geometry's nearest feature suggests a direction only, and [prepareTriangleGap](../../src/internal/surface-gap/prepareTriangleGap.ts) bounds the supports of all six corners along it outwards. Vertex errors and [boundGapRounding](../../src/internal/surface-gap/boundGapRounding.ts) are taken off before the comparison. Overflow is found on magnitudes or infinite box faces before opposite infinities meet, and it proves nothing.
- Total cost: Reviewed and applied. Let K be the triangle pairs whose outward world boxes lie no farther apart than `least` and the errors. K follows from the input alone. The request makes at most K feature tests, and none where the boxes of the whole surfaces part, because every tested pair passes this comparison first. A control without boxes tests all F by G pairs, which exceeds K as soon as one pair of triangle boxes lies farther apart. Leaf boxes and corners of the second surface are kept while the partners in the first are visited.

The focused floor and crossing cases passed. `#reads the triangles of a floor only near a body, however far the floor goes` allows one number of reads for floors of 512 and 2048 triangles, in both orders. That is a quarter and a sixteenth of what a walk without boxes reads.

`#asks only whether triangles cross, not where, whichever corner and surface come first` requires `null` for a crossing pair in every order of corners and surfaces, without one whole number made. Its control asks Geometry for the shares of the same two triangles and has to make some. The same case requires the distance worked out by hand for a pair beside it whose boxes still overlap.

`#never proves more than the distance of leaning plates whose boxes overlap`, `#measures stretched, skewed and mirrored frames in the world` and `#measures a body that its frame presses flat, whichever of the two it is` in the same test file detect a gap that is too large and one that is needlessly refused.

The case `##8327: proveGap shares frame inversion with nesting check, handles flat frame without double inversion, and precomputes leaf B bounds` requires 0.8 m between two flat plates whose frames have no inverse, and `null` above it. `#places beyond binary64 prove nothing, and an empty surface or an unlimited depth needs no proof` requires `null` for a frame that overflows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[readGapSide](../../src/internal/surface-gap/readGapSide.ts) uses the tree of the resting shape for an unbent surface and the posed tree for a bent one, which [poseCrossingPart](../../src/internal/surface-crossing/poseCrossingPart.ts) makes once for each surface. [readGapInverse](../../src/internal/surface-gap/readGapInverse.ts) keeps one inverse for each surface, also a failed one, so further partners invert nothing. [doesPieceLieWithin](../../src/internal/surface-gap/doesPieceLieWithin.ts) takes the same inverse and asks one point for each connected piece. The rounding bound of a surface is nine products and is calculated directly.

A surface keeps its frame, vertices and error for life, because `place` makes a new one for each placement. So the answer depends on the two surfaces and `least` alone. An edit makes another surface, and undoing it gives the answer of a fresh calculation. Nothing is global.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#checks a shared proof and a stationary way against fresh geometry after moves and undo` compares kept and fresh answers. `#inverts the frame of a surface once for all of its partners, also a flat one` requires one inversion for 8 and for 16 partners, and one for each partner where the surface is placed anew. Both passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result tells whether a proven gap and its nesting are still true of the present places. It tells nothing about the time between, and the declaration says so. [holdsGap](../../src/internal/surface-gap/holdsGap.ts) reads the proof and the two present places. A bent surface, another shape and another vertex error give `false`. It serves any pair that `prove` serves.

Render's [observePersistentLayerCollisions](../../../render/src/internal/collision-inspection/observePersistentLayerCollisions.ts) is the consumer. It keeps a proof for each pair of any drawn layer and asks for a new one when this one no longer holds. It takes the answer for the present frame only.

The focused Render cases covered the placed scene with and without a persistent world. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Unchanged surfaces and an infinite gap answer without arithmetic. No branch reads a vertex.
- Physical response: Reviewed and inapplicable. No motion is computed.
- Coupling: Reviewed and inapplicable. One pair is one question.
- Collision pruning: Reviewed and applied. A held proof replaces the whole search of the pair. A failed one excludes nothing.
- Continuous clearance: Reviewed and inapplicable. The answer is about one moment. Where the straight interpolation of the relative placement closes less than the gap, no surface crosses the other on it, so the present nesting equals the proven one whatever the true motion was.
- Contact and convergence: Reviewed and inapplicable. The bound is closed.
- Approximation: Reviewed and applied. The computed change of frame is a candidate, and `holdsGap` bounds outwards what it leaves on both boxes, including the error of its own inverse. A touch at the present places would be mapped to two points no farther apart than this rest and the present errors as far as the map enlarges them. Their sum has to be less than the gap, which already excludes the errors of the first places. A flat or overflowing map gives `false`.
- Total cost: Reviewed and applied. A moved pair costs at most two inversions, one composition and two residuals in two fixed buffers, whatever the F and G triangles are. The control asks `prove` again. For each pair whose boxes alone do not part it, that places at least two triangles and descends both trees, so it exceeds zero vertex reads.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#holds(), sinksNoDeeper(), and prepareWay() avoid per-call frame allocations and reuse staged way data at N=8 and 2N=16` is written to count no allocation and no vertex read. `#holds a proof while the way of one as seen from the other is shorter than the gap` detects a drift that is ignored, a common turn that is refused, and growth, another shape and another vertex error that are accepted. `#places beyond binary64 prove nothing, and an empty surface or an unlimited depth needs no proof` requires `false` for a present place that overflows. `#holds a proof through a common contraction only while the errors of the vertices still fit in` compares the answer with a fresh proof while both surfaces shrink and their errors do not. These focused checks passed. Independent review of the derivation remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The proof keeps the surfaces at which it was made, so small moves add up instead of resetting their reference. The two buffers of the calculation are overwritten before each use, no callback runs between, and no result stays in them.

Neither the proof nor a surface changes after it was made. The answer is therefore a function of the three inputs, and an edit of a place or an error and its undo give what a fresh call gives.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#checks a shared proof and a stationary way against fresh geometry after moves and undo` compares it with fresh proofs after a move and its undo. `#holds a proof while the way of one as seen from the other is shorter than the gap` changes the vertex error and restores it. Both passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prepareWay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result joins two placements of one surface and states how far its places may be wrong. [prepareGapWay](../../src/internal/surface-gap/prepareGapWay.ts) reads `from`, `to` and `straying`. The turn, its reverse, the height of its arc and the swept bounds follow on demand. Any motion compiled elsewhere can supply these inputs, and no schedule is made here.

Two places do not show how a surface moved between them. The caller therefore states `straying`, the greatest metres between a point and the straight line between its two places at the same share of the time. `Infinity` tells that nothing is known. Without the option a way stands for an even turn while the middle goes straight, or for straight vertices of a bent surface, and the declaration says that the proofs are then about this motion alone.

Render's [prepareMotionWayReader](../../../render/src/internal/inspection-identity/prepareMotionWayReader.ts) is the consumer. It knows the drawn scene only at placed instants, so it states the straying that the film tells for each part and span. In a film [selectFilmSubject](../../../render/src/internal/production-scheduling/selectFilmSubject.ts) asks three sources in `inspectPlaced` and takes the least answer. Each one gives an upper bound, or `Infinity` for what is not its own.

- Bodies: [prepareStagedStraying](../../../render/src/internal/production-scheduling/prepareStagedStraying.ts) bounds a rigid part of a staged body from the speed, the acceleration and the jumps of the link that carries it.
- Environment: a fixed place states 0.
- Crowds: `straying` of [prepareFilmPopulations](../../../render/src/internal/production-scheduling/prepareFilmPopulations.ts) bounds one rigid member, which the question names by its slot. [preparePopulationStraying](../../../render/src/internal/formation-instancing/preparePopulationStraying.ts) adds what the cues of the unit and of the member move a point at most. This sum d bounds the distance between any two of its places, so the point leaves the straight line by no more than d. A member on a staged body, or on a riding place that a body carries, adds d twice to the straying of a point fixed to the link that carries it, which [prepareCarrierStraying](../../../render/src/internal/production-scheduling/prepareCarrierStraying.ts) reads. Film names that link in [prepareCrowdViews](../../../film/src/internal/populations/prepareCrowdViews.ts), for a riding place through `carriersForPath` of [prepareRidingPlaces](../../../film/src/internal/reader/prepareRidingPlaces.ts). A riding place that no staged body carries never moves, so its member has the ordinary bound d.

A member of a crowd stays unknown in each of these cases:

- It plays a cycle, morphs or deforms in a shader.
- Its batch has several levels of detail.
- A cue changes the layout, or the member leaves or enters, within the span.
- The span crosses a cut, or the environment of the shot has timed states.
- The body that carries it is absent, unread, parted or without a bound, picks its placement up after the span begins, or shares the placement with another body.

Skins, morphs and webs are unknown as well. For all that is unknown Render leaves the option out and certifies nothing by the way: [boundPairMeeting](../../../render/src/internal/inspection-identity/boundPairMeeting.ts) says so, and such a pair ends as the limit `motion-unbounded`.

Focused motion checks passed for the stationary ends, sliding ball and diagonal sheet. Full Render checks and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Preparation computes two error bounds, and none for a surface without triangles. Each further quantity is computed when a pair first needs it.
- Physical response: Reviewed and inapplicable. The motion is given.
- Coupling: Reviewed and inapplicable. A way belongs to one surface.
- Collision pruning: Reviewed and applied. Preparation makes no test. [sweepGapWay](../../src/internal/surface-gap/sweepGapWay.ts) builds swept triangle bounds only when a bent pair needs them.
- Continuous clearance: Reviewed and applied. [measureTurnArc](../../src/internal/surface-gap/measureTurnArc.ts) bounds the distance between a point of an even turn and its chord by one eighth of the greatest acceleration, rounded up. A stated straying replaces this height where a proof follows the straight line. Where a proof follows the turn, both are added, because the turn itself leaves the line by its arc.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and applied. [readGapTurn](../../src/internal/surface-gap/readGapTurn.ts) states in `off` how far its motion misses the two ends, and adds 256 epsilons of the reach for the rounding of a frame placed between them. Its comment derives at most 104 for a coordinate from the operations of the turn, and the root of 3 makes that less than 181. Overflow and a flat frame give no turn.
- Total cost: Reviewed and applied. K partners read one turn, one reverse, one arc and one sweep. The control prepares a way for each partner and computes each of them K times, which exceeds one for K above 1.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#holds(), sinksNoDeeper(), and prepareWay() avoid per-call frame allocations and reuse staged way data at N=8 and 2N=16` is written to require fewer allocations than fresh ways. `#places beyond binary64 prove nothing, and an empty surface or an unlimited depth needs no proof` reads an `unsure` of 0 from an empty way. `#a stated straying is charged to the gap of rigid, turning, resting and bent surfaces` gives a straying of 0, some metres and `Infinity`. `src/internal/surface-gap/readGapTurn.test.ts#a frame between two places far from the origin misses the even turn by no more than it states` compares frames between both ends with the turn in closed form, forwards and backwards, near the origin and a thousand kilometres away. The focused straying case passed. No independent review of the derivation exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Everything kept belongs to the way and depends on its two ends and its straying alone, and none of them changes afterwards. Another end or another straying needs another way. A turn that cannot be read is kept as such and is not tried again. So a way that is used again after an edit and its undo answers as a fresh one.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#the way of one surface is worked out once for all of its partners` requires no further vertex read for nine more partners. `#checks a shared proof and a stationary way against fresh geometry after moves and undo` compares a shared way with fresh ones. Both passed in the focused run.

Render keeps ways by their two ends and their straying, because a part at rest has the same two surfaces in spans whose straying differs.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.boundMeeting

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the part of a time in which two surfaces may meet, or `null`. [boundGapMeeting](../../src/internal/surface-gap/boundGapMeeting.ts) chooses between [boundTurningMeeting](../../src/internal/surface-gap/boundTurningMeeting.ts) for unbent pairs and [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) for the others. Both read only the two ways and the tolerance.

The answer covers the motions that the ways state and every motion that strays no farther than they allow. Equal relative placement at both ends proves nothing by itself. In the public case of a head and a pupil that turn by 60 degrees, straight middles bring the centres from 0.13 m to about 0.1126 m, less than the 0.125 m of both radii. The two could also part and come back. Such a pair stays open.

Render consumes it in [boundPairMeeting](../../../render/src/internal/inspection-identity/boundPairMeeting.ts) and [observePlacedSceneCollisionMotion](../../../render/src/internal/inspection-identity/observePlacedSceneCollisionMotion.ts). Both read `null` as clearance of the drawn motion only where the straying of both parts is known, and their ways carry it. An unknown one ends as the limit `motion-unbounded`. A missing pose leaves the whole time open, and swept boxes are widened by the straying before they part a pair.

`packages/render/src/internal/inspection-identity/observePlacedSceneCollisionMotion.test.ts#finds a needle that crosses a thin diagonal sheet by a small motion` and `#a part that stands alike at both instants is clear only with a bound on its way between` passed in the focused run. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An unchanged surface without triangles needs no search. A pair with fixed axes and a drift below the tolerance needs no turn. Turns with such a drift need no step. An infinite straying or a turn that cannot be read ends before any step.
- Physical response: Reviewed and inapplicable. The motion is given.
- Coupling: Reviewed and inapplicable. One pair is one question.
- Collision pruning: Reviewed and applied. [stepGapBoxes](../../src/internal/surface-gap/stepGapBoxes.ts) tries sixteen directions before any triangle. A bent pair compares swept boxes, then one direction that may part both triangles all the way through [areTrianglesSeparated](../../src/internal/continuous-contact/areTrianglesSeparated.ts), and only then its fifteen pairs of faces, corners and edges.
- Continuous clearance: Reviewed and applied. A step is a proven gap over the greatest closing speed, rounded down. Both walks charge the errors of the ends, those of the interpolated frames and the straying of both surfaces. A bent pair keeps the errors and the straying as its least distance.
- Contact and convergence: Reviewed and applied. At most 16 box steps and 8 surface steps run from each end. What remains is returned as a possible meeting.
- Approximation: Reviewed and applied. The drift between two turning bodies is bounded for every moment by three parts: the difference of the ways of their middles, the arc of the offset of the middles about the pole, and the radius times the difference of the two turn vectors. It has to stay within the tolerance after the errors and the straying are taken off twice. Turns that differ by rounding are admitted by their difference and not refused for it.
- Total cost: Reviewed and applied. A pair with such a small drift costs one constant comparison instead of up to 32 box steps and 16 descents. A descent makes at most K feature tests, where K counts the triangle pairs whose boxes at that moment come within the way that is left and the least distance. A bent pair makes one direction test for each of the K pairs whose swept boxes come within the least distance, and fifteen more only where the direction does not part them. Without boxes a control tests all F by G pairs in every descent, and without the direction it makes fifteen tests for each pair. It exceeds the bound as soon as one pair of boxes keeps apart, and no descent starts where the box steps join.

The focused floor, pole, straying and bent feature cases passed. `#reads the triangles of a floor only near a body, however far the floor goes` bounds the reads of a way that one descent proves, for floors of 512 and 2048 triangles. The limits of 16 and 8 steps are constants of the source, and no case counts the steps.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#a pair that one carrier turns stands alike at both ends and may still meet between them` and `#two bodies that change places by half a turn meet on the way` require an open time that holds the middle of the way. `#a pair about one pole keeps what it has, even a touch` proves a touching pair, also with two turns that differ by little, and refuses a greater difference and a vertex error above half the tolerance. `#a stated straying is charged to the gap of rigid, turning, resting and bent surfaces` stands on either side of each gap. `#nothing thin or fast slips through between the ends, at any size` and `#a turning rod meets what its tip sweeps over, and nothing beyond it` detect a meeting that is missed. `#a turning body beside a bent one is not taken to go straight` guards the bent path.

`#bent triangles that slide past each other in parallel planes are proven at a tenth of a micrometre` guards the one direction that is tried for both triangles. The search for two edges ends at a micrometre and could not prove the edges that pass over each other. `#asks corners and edges of bent triangles only where no one direction parts both` counts the directions that are tried. After preparation, the three axes and the first normal take four square roots. Even one feature test would require another. In the control, the moving triangle stays at x + z ≥ 0.3 and the fixed triangle at x + z ≤ 0. None of the nine directions tried by [areTrianglesSeparated](../../src/internal/continuous-contact/areTrianglesSeparated.ts) proves that separation, so the six corner and nine edge tests require at least fifteen further roots. The focused run confirmed both counts and both clearance results.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Turns, their reverse, arcs and swept bounds come from the two ways, so further partners prepare nothing again. The frames placed at a moment live in two fixed buffers without a callback between writing and reading. The answer keeps no state and depends on the two ways and the tolerance alone, so an edit and its undo give what fresh ways give.

[boundPairMeeting](../../../render/src/internal/inspection-identity/boundPairMeeting.ts) hands on an interval that it already has instead of asking twice for the same span.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#checks a shared proof and a stationary way against fresh geometry after moves and undo` compares shared and fresh ways for translations, and `#a turn that is edited and undone is read as a fresh one against a shared way` does so for turns. Both passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.sinksNoDeeper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result tells whether one plane proves that two surfaces sink no deeper than the depth and the tolerance together. [proveShallowPassage](../../src/internal/surface-gap/proveShallowPassage.ts) reads the two ways and these two numbers. Rolling, sliding and resting bodies share it. The proof covers the motions of the ways and every motion that strays no farther than they allow. An unlimited depth holds at once.

Render's `boundPairMeeting.ts` is the consumer. It reads `true` as a pair that hides nothing in the span. Its ways carry the straying where the film tells it, so a body that dips deeper between two placed instants is not certified. Where the straying is unknown the pair ends as the limit `motion-unbounded`, whatever this answer is.

`packages/render/src/internal/inspection-identity/observePlacedSceneCollisionMotion.test.ts#proves a ball that slides on a floor without any instant between` passed in the focused run. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An unavailable arc, an infinite straying or another shape ends the question. A direction that the boxes prove reads no vertex.
- Physical response: Reviewed and inapplicable. No motion is corrected.
- Coupling: Reviewed and inapplicable. One pair is one question.
- Collision pruning: Reviewed and applied. At most nine directions in two orientations reach the boxes. Only undecided ones descend the tree, or read the used vertices of a bent surface.
- Continuous clearance: Reviewed and applied. Along a fixed direction the room is concave where vertices go straight, so its ends bound it. What both surfaces leave that line by is taken off: the stated straying, or without one the arc of the turn.
- Contact and convergence: Reviewed and applied. Nothing is iterated. `false` leaves the pair to the caller.
- Approximation: Reviewed and applied. The threshold is rounded up and charges the errors of both ends and the rounding of the projections.
- Total cost: Reviewed and applied. Equal and reversed axes are tried once. Let D be the number of the at most eighteen oriented directions that the boxes leave undecided. The boxes cost a fixed number of products for each direction. Then at most 4 D supports are read, and none once a direction proves the pair. In each one a node is opened only when its box reaches below the least corner found so far. A control that scans the vertices of both surfaces at both ends for each direction reads all of them even where D is 0, and so exceeds the bound for every pair that the boxes decide.

`#finds the lowest vertex of a dish without reading most of the others` allows half of the reads of a scan for 32 cells along each side and a quarter for 64, and requires the answer of that scan. It passed in the focused run.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#a body that lies on another one may roll and slide, and sink by the depth alone` detects a missing arc, a depth that is charged twice or not at all, and a straying that is not taken off. `#places beyond binary64 prove nothing, and an empty surface or an unlimited depth needs no proof` gives an unlimited depth. `#reads the vertices of two bodies that touch only where their boxes do not decide` detects needless reads. `#holds(), sinksNoDeeper(), and prepareWay() avoid per-call frame allocations and reuse staged way data at N=8 and 2N=16` counts no allocation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Arcs, straying and errors come from the ways and trees from the shapes. The fixed buffers hold directions, ranges and the stack of one call and no result. The answer depends on the two ways, the depth and the tolerance alone, so a depth that is edited and restored gives what a fresh call gives.

`src/services/AutoMoviePhysicsSurfaceGap.test.ts#checks shallow passage with a shared way against fresh geometry after edits and undo` compares shared and fresh ways after an edited depth is restored and passed in the focused run.

- satisfied: true
