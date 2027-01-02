# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prove` forwards the prepared bodies and caller request to `proveClearance` after preparing grounds through `src/internal/clearance/prepareClearanceGrounds.ts#prepareClearanceGrounds`. The request supplies ordered pairs (apart, inside or measured), domain ranges, `place`, `vary`, optional `bend`/`empty`/`closed`/`close`/`shapes` callbacks, slack, resolution, `until`, optional `blockedGap`/`preserveLeaves` and pose budget `most`. It returns one answer per pair with type clear/below/undecided/unchecked, proven least distance, ordered unresolved spans and reason. Physics owns motion bounds, domain division and verdicts; the caller supplies pose and motion bounds. No branch names a subject.

The operation proves separation over supplied domains and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A budget below one pose or a request without a testable pair returns before constructing a shape, workspace or pose. `bend` is queried only when travel bounds leave a pair open, and once per span shared by all pairs. `until: "first"` stops at the first admitted breach.
- Animation separation: Reviewed and applied. Every pose is computed from the caller's `place`/`vary` and supplied shapes; no dynamics simulation starts, no authored pose is overridden and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and applied. Each pair is proved from the supplied shared-frame place/vary bounds; no carrier motion is re-simulated. At every span the proof empties the shared interface group and evaluates all pairs independently, while a `closed` constraint drops poses the caller declares impossible. No coupled reaction group is solved.
- Clearance pruning: Reviewed and applied. A pair whose balls remain apart by gap plus travel needs no narrowphase; `src/internal/clearance/sweptApart.ts#sweptApart` separates swept links along a fixed direction before narrowphase. Every omission compares outward lower bounds with the cutoff. Winding is delegated to the clearance reader only after box and sweep checks survive.
- Continuous clearance: Reviewed and applied. Given endpoint excesses a and b and travel L of both surfaces, no pose of the span lies below `(a + b - L)/2`; a second bound uses projection width along a face/edge direction minus bounded-acceleration sag. All sums and halves round outward. `boundPairWidth.ts` includes core turn error over a ground, and `boundAxisGap.ts` takes extents outward from pre-addition components.
- Geometric refinement: Reviewed and applied. Halving stops when a span is clear within the slack, when a breach is localized to resolution and slack, or when the pose budget is exhausted; unresolved work returns `undecided` or an open span with least -Infinity, never clear. A missing or infinite motion bound yields `unchecked`. `closed` distance within a tenth of the slack drops impossible spans; a breach must exceed by that tenth. Exhausted budgets remain reported as open spans.
- Approximation: Reviewed and applied. Prism and affine enclosures include their full excess; uncertified distances widen by their error on both sides before a verdict. An open surface whose passage the slack cannot exclude is `unchecked`; depth through a triangle surface may be shallower than shortest escape, so an admitted-depth-uncertain gap can remain undecided as documented.
- Total cost: Reviewed and applied. The walk places at most `most` poses shared by all pairs; a far pair is proven from two poses regardless of duration, while near-contact poses grow with log of width/slack. Waiting spans keep travel bounds and do not repeat `vary`/`bend` unless a deeper place is found; equal testable rows share one walk per visited pose instead of one walk per row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prove` takes trees, cores and balls by reference and builds no shape tree. It prepares each link's form for the current slack once before the first pose in request-local grounds that die on return. Within the walk neighbouring spans share endpoint poses/readings through `src/internal/clearance/preparePartBounds.ts#preparePartBounds`, and a second deepest-place search starts from the first open spans. Returned points/spans copy any mutable pose buffer from `close`; no pose or finding outlives the call and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns a function that accepts a prepared body set and yields a `Prove` function for repeated questions, using one `prepareClearanceGrounds` instance and the same `proveClearance` as `prove`. Kept forms are found by solid list and slack, not by name; a re-entrant question on the same set gets its own grounds to avoid sharing live walk buffers. Physics owns kept forms and walk buffers; the caller supplies bodies and questions. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Taking a set reads carriers only; each form is prepared on the first proof that needs its link, and a workspace on the first walk. A proof without budget or testable pair prepares neither.
- Animation separation: Reviewed and applied. Poses come from caller callbacks; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The prepared function serves one set of bodies and pairs independently; no coupled carrier motion is recomputed.
- Clearance pruning: Reviewed and applied. Questions run the same swept/ball outward pruning as `prove`, with ground forms retained across questions.
- Continuous clearance: Reviewed and applied. Every question runs the `prove` continuous-clearance walk, so the same outward bounds and interval verdicts hold.
- Geometric refinement: Reviewed and applied. Slack, resolution, budget and unresolved-span reporting are forwarded unchanged to `prove`.
- Approximation: Reviewed and applied. Only cylinder prism form depends on slack; forms are retained per slack so a finer proof never reads a coarser prism.
- Total cost: Reviewed and applied. K questions over D solid lists at one slack prepare at most D forms instead of K·D; lists without cylinders are shared across slacks, and a new slack copies only solid records requiring per-slack overlap history. Retained table bounds are at most 64 slacks and 512 lists per slack with LRU eviction; workspace rebuilds only when a core exceeds capacity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Links of different sets sharing a solid list share its retained form; cylinder side-count prisms share one angle/face table owned by preparation. Whether a link's turn leaves solids fixed is cached per link of a set, while carriers are read anew per set. A retired slack releases its overlap histories and grounds; no kept entry stores a distance, pose or finding, so post-edit proofs read only their own poses. Changing shapes are resolved per proof and not retained. All state belongs to the returned function and nothing is global.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.proveOpeningPieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proveOpeningPieces` forwards an `IOpeningPiecesProps` request to `src/internal/clearance/proveOpeningPieces.ts#proveOpeningPieces`, returning ordered continuous `blocked` and `undecided` pieces plus `minimumLowerBound` and point witnesses. Inputs include a prepared proof function `ask`, ordered link pairs, half-open time domain, required gap, falling `slacks`, resolution, placement/variation callbacks, optional bend/shapes and optional per-interval budget. Physics owns slack refinement and ordered piece output; the caller owns poses and geometry laws. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Empty pairs return an empty result with infinite lower bound. An invalid domain, negative gap, nonpositive resolution or empty slack list returns unsupported undecided pieces across the whole domain without granting clearance. Only unresolved spans continue to the next slack; blocked witnesses and proven clear lower bounds are retained.
- Animation separation: Reviewed and applied. All poses and bounds come from caller callbacks; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Each slack pass submits pairs at their actual link indices with their supplied gap; no carrier motion is re-simulated. Neighbouring spans with identical ordered pair lists share the immutable submitted pair array within a slack.
- Clearance pruning: Reviewed and applied. The call relies on `ask`/`prove` ball and swept outward bounds; it does not read geometry directly. Spans with no remaining pair are not queried, and only unresolved spans enter the next refinement queue; identical start/end spans are merged into one work part.
- Continuous clearance: Reviewed and applied. Each slack pass asks `prove` for continuous pieces over the full span; padded thresholds and protected physical gap use outward `upperSum`/`lowerSum`, and a breach in one span does not certify another. Piece output preserves ordered continuous blocked spans and unresolved brackets.
- Geometric refinement: Reviewed and applied. Falling slacks refine only unresolved spans; a valid budget must be a positive integer or Infinity, otherwise budget-undecided pieces are emitted. When slack ≤ 0 or padded gap overflows, unsupported pieces are returned and minimumLowerBound becomes -Infinity rather than clear. Exhausted budgets and refinement resolution end as undecided, never clear.
- Approximation: Reviewed and applied. Gap plus slack and gap minus slack are outward rounded; each pass uses the requested slack and resolution, and its result carries the slack-based proof threshold. No curve interpolation is performed.
- Total cost: Reviewed and applied. Refinement retains only unresolved spans in a start/end map, reuses an unchanged pair array within a slack, and hoists resolution/domain buffers outside loops. Each admissible span pays one `ask` call per slack until resolved; blocked and proven spans are not re-asked at finer slacks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The refinement queue, lookups and placed-pose counter belong to one call; the caller's request and prepared proof are not mutated, and no prior slack lookup survives into the next turn. Returned pieces and witnesses are fresh objects, and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IShapes.solids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapes.solids` is the caller callback used by the clearance proof to read the solids of one link at one domain point, returning a solid array or null to retain that link's static solids from `bodies`. Physics calls it only for links and spans whose shapes may change; returned immutable array identity allows prepared shapes to be reused at equal control values. The callback's values are supplied by the caller; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked for a link only when the proof needs that link's shape at a placed domain point; a null result requests no dynamic shape work and leaves static solids in place.
- Animation separation: Reviewed and applied. The callback supplies shape declarations only; it starts no dynamics simulation, overrides no pose and mutates no supplied curve, timing or attachment by contract.
- Relative-frame coupling: Reviewed and inapplicable. Each link's solids are returned in its own frame; no carrier motion or cross-body reaction is resolved by the callback.
- Clearance pruning: Reviewed and applied. Shapes are used behind the proof's ball and swept-bound pruning; unrequested links are not passed to the callback.
- Continuous clearance: Reviewed and applied with `IShapes.change`, which bounds surface travel over the span; identical shape references allow the proof to keep the same bounds for the whole span.
- Geometric refinement: Reviewed and inapplicable. The callback returns exact solid arrays at one point and performs no root refinement.
- Approximation: Reviewed and applied through the requirement that equal control values return the same immutable array reference; the proof reuses prepared forms only on that identity and otherwise prepares at the new point, without interpolating shapes.
- Total cost: Reviewed and applied. Repeated control points returning the same array reference reuse prepared shapes instead of rebuilding trees and cores; null avoids preparation for unchanged links.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returned arrays are treated as immutable; equal reference across control values permits prepared hierarchy reuse within the proof. The callback is request-scoped and may be called at arbitrary domain points without history; the proof keeps no shape after the call and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IShapes.change

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IShapes.change` is the caller's upper-bound callback for total surface travel of a link's variable solids within a domain span `[from,to]` (or parameter box for multiple parameters). It returns zero for constant shapes and Infinity when no bound is known. Physics uses it only to widen swept bounds; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The bound is read only for links whose solids vary over a span; constant links return zero and are treated as static without extra narrowphase or preparation.
- Animation separation: Reviewed and applied. The callback supplies a geometric bound only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Travel is measured in the link's own frame and applied independently per pair; no carrier motion is re-simulated.
- Clearance pruning: Reviewed and applied. The returned travel widens swept boxes before an omission; Infinity disables the swept exclusion and forces conservative proof rather than unsafe pruning.
- Continuous clearance: Reviewed and applied. The bound covers any two points in the span, including intermediate bulge or reversal, not just endpoint difference; the proof adds it to both surfaces with outward rounding before certifying a span apart.
- Geometric refinement: Reviewed and inapplicable. It supplies an interval bound and performs no refinement itself.
- Approximation: Reviewed and applied as a caller-supplied conservative bound; a bound that is too small is outside the contract, and Infinity is the safe unknown value used when no bound exists.
- Total cost: Reviewed and applied. One call per link per span parameter bound supplies all pairs using that link; a zero bound adds no work, and Infinity causes undecided/unchecked rather than unnecessary subdivision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Bounds are read per span and not retained across calls; the callback may depend freely on the current link and span. No hierarchy is prepared by this entry, and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.IOpeningPiecesProps.most

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IOpeningPiecesProps.most` is the optional caller callback giving the pose budget for a refined interval; when absent `proveOpeningPieces` uses `4 * ceil(span / resolution) + 1024`. Physics owns budget enforcement and returns budget-undecided pieces when the budget is invalid or spent; the callback supplies the limit. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked only for spans with a usable padded threshold; a span with nonpositive slack or overflowing threshold is marked unsupported without asking for a budget.
- Animation separation: Reviewed and applied. The callback supplies a numeric limit only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The budget limits one interval's proof walk and forms no reaction group.
- Clearance pruning: Reviewed and applied. The returned budget is passed to `prove` as `most`, bounding poses/narrowphase work; invalid budgets produce `budget` undecided pieces before any ask.
- Continuous clearance: Reviewed and applied. Budget spending never turns an unresolved span into clear; `prove` returns open spans and `proveOpeningPieces` preserves them as `undecided` with reason `budget`.
- Geometric refinement: Reviewed and applied. A budget must be a positive integer or Infinity; exhausted or invalid budgets stop refinement as undecided without relaxing resolution or slack. The default scales with span/resolution.
- Approximation: Reviewed and applied. Budget only limits refinement completeness; verdicts remain bounded by the same slack/resolution contract and an exhausted search is not approximated as clear.
- Total cost: Reviewed and applied. The callback is called once per admissible unresolved span per slack, and a smaller returned budget bounds the number of poses placed by that proof call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback owns any state and is read fresh for each interval; the opening-pieces call stores no budget across spans and has no global cache.

- satisfied: true
