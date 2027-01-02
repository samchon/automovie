# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.measureArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureArea` forwards caller links, rest frames, stream direction and flow specification to `src/internal/fluid-drag/measureLinksDragArea.ts#measureLinksDragArea`. It returns the effective projected drag area `C_D * A` of all links at rest under the inviscid stream, using the same fluid law as flow forces. Every link solid, frame, direction and flow value is caller-supplied; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each link with solids is projected once along the stream direction; links without a frame or a zero-length direction yield area zero with an error rather than reading solids. Missing drag uses the declared default with a warning.
- Animation separation: Reviewed and applied. The area law is static geometry under a prescribed flow; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Each link is projected in its supplied rest frame independently; no carrier motion or reaction group is simulated.
- Clearance pruning: Reviewed and inapplicable. No collision pairs or surface intersection queries exist; only projected area of each solid is evaluated.
- Continuous clearance: Reviewed and inapplicable. One rest pose is evaluated.
- Geometric refinement: Reviewed and inapplicable. Area evaluation is a closed-form projection/ellipsoid formula, not an iterative solve.
- Approximation: Reviewed and applied with stated limits. A solid projects by the ellipsoid through its three face-visible extents; a ball and each convex solid along its own axes are exact for the inviscid law, while hollows, shaded solids and thin sheets across axes can be under/overestimated without a universal factor. The returned value is that stated approximation, and finding order follows link/solid declaration.
- Total cost: Reviewed and applied. One measurement pass over each solid's faces reads each solid once; separate per-link body measurements would repeat the projection per link. Scale is linear in links and solid faces, with no persistent allocation beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads only the supplied links, frames, direction and flow and retains nothing; repeated calls with edited links recompute from current data. No hierarchy is prepared and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.normalizeLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`normalizeLinks` forwards the optional report callback, measured whole-body drag, link list and rest frames to `src/internal/fluid-drag/normalizeLinksDrag.ts#normalizeLinksDrag`. It returns the links with per-link drag multipliers matching the measured whole-body drag along its measured direction, or the original links unchanged when drag is null/invalid. Each reason for skipping is sent to `report` as an error or warning. All inputs are caller-supplied and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. With `drag === null`, no links are copied and `links` is returned directly. With a valid drag, each solid-bearing link's shown area is computed once and the multiplier is `(coefficient * area) / shown`; invalid coefficient/area/direction or zero shown area returns unchanged links and reports the cause.
- Animation separation: Reviewed and applied. The operation redistributes a measured static drag coefficient onto links; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Each link receives an independent multiplier in its supplied rest frame; no moving carrier or coupling group is simulated.
- Clearance pruning: Reviewed and inapplicable. No collision pair or winding query exists.
- Continuous clearance: Reviewed and inapplicable. One static rest configuration is normalized.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement; multipliers are direct ratios.
- Approximation: Reviewed and applied with the same projection limits as `measureArea`; normalization exactly undoes the projected area along the measured direction under the model's stated ellipsoid law, and every unrepresentable multiplier or unreadable measurement is left unchanged with a reported reason rather than approximated.
- Total cost: Reviewed and applied. One pass over links and solids; `measureLinksDragArea` is called once for the body instead of once per link, saving factor L on `l` links. Only changed links are copied; report callback receives findings without allocating a result copy on rejection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No input is retained; each call uses the current links, frames and drag measurement, and returned links either alias the input or a fresh shallow copy with replaced flow fields. No hierarchy is prepared and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.INormalizeProps.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`INormalizeProps.report` is the optional caller callback receiving each reason a measured drag is not laid on the links. `normalizeLinksDrag` invokes it with an error for a measurement it could not read and a warning for every other reason, before returning unchanged links. The callback's findings belong to the caller; Physics only classifies and emits them. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is called only when a drag normalization is rejected or partially assumed; a valid normalization or `drag === null` calls it zero times (unless a stated drag has no meaning, where it reports once per reason).
- Animation separation: Reviewed and applied. The callback receives findings only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated by invoking it.
- Relative-frame coupling: Reviewed and inapplicable. Findings concern one measured whole-body drag and link frames; no reaction group is formed.
- Clearance pruning: Reviewed and inapplicable. No spatial pair query occurs.
- Continuous clearance: Reviewed and inapplicable. No interval or clearance claim is made.
- Geometric refinement: Reviewed and inapplicable. No solver refinement invokes the callback.
- Approximation: Reviewed and applied. Each rejected normalization reason is reported exactly once with its classification (error vs warning) so callers can see why an approximation was not applied.
- Total cost: Reviewed and applied. At most one callback per cause; repeated identical reasons for the same measurement are not re-emitted per link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and invoked synchronously during `normalizeLinks`; Physics stores no findings after return and keeps no cache across calls.

- satisfied: true
