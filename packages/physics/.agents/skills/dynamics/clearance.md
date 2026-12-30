# Prove clearance over time

For the required bodies, reuse valid results retained by Compiler. Prepare missing or invalidated collision hierarchies and broadphase frontiers once before reads. Keep mutable collision state local to the request.

## Exclude a pair

Bound both surfaces' motion and deformation over the [whole interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). Account separately for placement error and travel along the analytic path. Round bounds outward.

[Certify the comparison](numerics.md#decisions) from the supplied binary64 placements. If the bounds leave a possible tie, resolve it exactly when the comparison reduces to a sum of products.

For a sphere distance query, use Geometry's signed gap and both bounds from one evaluation. Retain both bounds for the interval proof even when the pair falls outside the requested range. Preserve the witnesses for a reported breach.

For a spherical wall, negate the signed gap to obtain the inside margin. Negate and swap the bounds. Use the candidate's own bounds when choosing the least margin. Allow a different solid to supply the lower bound for the whole link.

Skip a contact test only when the bound excludes contact. For a clearance request, prove the requested gap within its tolerance even when the surfaces are separated.

Run narrowphase, winding or containment tests only when the bound cannot decide. Check for cloth wholly inside a closed obstacle even when the surfaces never cross.

Reuse a proof only for the same moving surfaces, a covered interval and a gap it proves. Never infer an exact distance from exclusion of contact.

## Placed surfaces

Carry local geometry and relative placement through link enclosures, swept bounds, tree queries, wall tests and witness reconstruction. Compare those results with the same pair placed near the origin.

Use Geometry's triangle predicates for area and parity. For a ball against a packed mesh, bound boxes using the local center and its coordinate error. Compare exact squared distances to projections on the original placed triangles. Prune by the unsigned nearest distance even inside a closed surface. If the center can change sides within the coordinate error, resolve the side by exact ray parity with a consistent half-open edge rule.

Choose the sign for separation or containment before subtracting the radius and rounding. Preserve both bounds for the proof. Apply the strict cutoff before publishing either witness.

For each ball inside a compound wall, choose the greatest signed margin over the individual walls. Then take the least of these margins over the balls. When bounds coincide, compare exact signed projections where available. Keep the first witness on an exact tie. Never infer order from uncertainty interval width alone. Report the downward-rounded lower bound for the union.

## Open meshes

For a convex solid cutting an open mesh, search overlapping branches for the deepest signed cut against any one face. Include crossings by the core even with zero growth radius. Use that depth for the witnesses, cutoff and proof. Never infer the shortest translation that clears several sheets together from that depth.

Check passage separately in both orders. For an open surface other than terrain, report the pair as untested if the requested gap plus any opposing solid's growth radius is at most the proof slack. Never rule out passage through a sheet from one pose.

## Report the result

Report each collision's pair, time and witnesses.

Mark a pair as untested when its distance or motion bound is unavailable. If the search exhausts its budget without proving clearance or finding a breach, report the unresolved intervals as undecided.

Never drop an active contact or relax a requested tolerance to clear a failure.
