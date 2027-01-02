# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's link list to `src/internal/clearance/prepareClearance.ts#prepareClearance`. For each link it validates solids and carrier order, mends or omits a broken surface, records one fault string or null, computes a link ball, builds surface trees for meshes and non-plane grounds, and builds convex cores for other solids. The carrier index of a link that does not precede its own link is repaired to -1. Every result comes from the caller's link declarations; no branch names a subject.

Physics owns collision forms and their faults; Geometry supplies convex cores, exact turned boxes and triangle area checks through its public root. The preparation describes static shapes and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Empty links take a shared empty row. Trees are built only for meshes and non-plane grounds, cores only for other solids; the one-shot path creates no cross-call retention maps. Each distinct solid or identical link list builds one form per kind at most once.
- Animation separation: Reviewed and applied. The preparation describes shapes at rest; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Link solids are captured in their own link frames; no carrier motion or attachment interval is simulated.
- Clearance pruning: Reviewed and applied. Balls and trees are the structures later clearance readings use to reject pairs and nodes; preparation itself queries no pair and performs no winding.
- Continuous clearance: Reviewed and inapplicable. No interval is queried; ball bounds include the turning error of every core so later proofs can use them at any supplied pose.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs; card hull and tree construction are deterministic.
- Approximation: Reviewed and applied. Each link ball encloses all solids with outward rounding. A cylinder prism encloses the cylinder after `cylinderPad`/`cylinderSpread` enlargement. A turned mesh retains original corners and rotation beside rounded world corners for exact projection, and its tree boxes include the turn rounding error.
- Total cost: Reviewed and applied. L links with D distinct valid solid lists enclose D lists and build one form per distinct solid; repeated lists share forms by identity. Repeated cylinder side counts share angle/prism tables prepared once. Peak memory is the returned structure plus the request-local lookup tables, which die on return.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every later reading or proof takes the returned balls, trees and cores by reference and does not rebuild them. Within one request, solid lists are deduplicated by identity in a table that dies on return; the carrier check runs before that lookup so equal lists keep their own faults. A broken solid never enters the shared table, so each later occurrence reports its fault in place. No global cache exists, and a restored edit prepares a fresh result.

- satisfied: true

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepareSelections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSelections` delegates to `src/internal/clearance/prepareClearanceSelections.ts#prepareClearanceSelections` and returns a function that answers successive link selections like `prepare` while retaining forms of valid solids between calls. Solids marked temporary are built for one selection only and never retained; keys are immutable solids and lists supplied by the caller. Physics owns retention lifetime, bounded by the returned function; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Retention maps are created lazily on their first valid entry, so an empty selection or a temporary-only selection creates none. A known list avoids rereading its solids; each selection still checks its own carriers and writes its own faults and ball buffer.
- Animation separation: Reviewed and applied. Shapes are static descriptors; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Links remain in their own frames; no coupling or carrier motion is shared across selections.
- Clearance pruning: Reviewed and applied. Retained balls and trees are the same structures used by later readings to omit pairs and nodes; no pair is checked during selection.
- Continuous clearance: Reviewed and inapplicable. No interval is queried.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Retained forms are exactly those `prepare` builds, with the same outward balls, prism enclosures and rotation tolerances.
- Total cost: Reviewed and applied. K selections of one valid list build it once and copy its four ball numbers K times, instead of K builds. The bounded LRU tables keep at most 1024 solids, 1024 single lists, 256 single-list names and 256 longer lists; eviction retires the least recently used entry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A repeated immutable list takes its trees, cores and ball by reference on later selections; each selection still writes its own ball buffer, carrier checks and ordered faults, so one selection cannot alter another. Faulty lists and temporary solids are never kept, so their findings repeat on every selection. A replaced list is a new key; restoring a still-retained list finds its old forms. The maps belong to the returned function, never global.

- satisfied: true

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`join` forwards the prepared link lists of several bodies to `src/internal/clearance/joinClearances.ts#joinClearances` and returns one combined prepared structure. Each link, fault, ball, tree and core is taken from its part; carrier indices shift by the number of links in earlier parts, while world carriers keep -1. Physics owns the joined carrier numbering; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. With one part, or one populated part among empty parts, the part is returned unchanged without allocation. Preparing a combined set anew would rebuild every tree and core; join reads no solid.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Links are only renumbered into one list; no frame motion is simulated or coupled.
- Clearance pruning: Reviewed and applied. The balls, trees and cores of the parts stay valid for later clearance queries; join queries no pair.
- Continuous clearance: Reviewed and inapplicable. No interval is queried.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Every number is copied unchanged; only carrier indices are offset by the link count of preceding parts. No new rounding is introduced.
- Total cost: Reviewed and applied. For L links, join allocates four link-row lists and one 4L ball buffer, and copies a link record only when its carrier number changes. The cost grows linearly with link count and reads no solid geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned trees, cores and solid lists alias the parts' immutable forms, so later readings and proofs reuse them without rebuilding; grounds lookup uses the same lists. Replacing one part leaves other parts untouched, and replacing a source list yields a new joined result when asked again. No state survives the call and no global cache exists.

- satisfied: true
