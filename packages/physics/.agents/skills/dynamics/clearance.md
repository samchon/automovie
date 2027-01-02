# Prove clearance over time

For the required bodies, reuse valid results retained by Compiler. Prepare missing or invalidated collision hierarchies and broadphase frontiers once before reads. Keep mutable collision state local to the request.

## Exclude a pair

Bound both surfaces' motion and deformation over the [whole interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). Account separately for placement error and travel along the analytic path. Round bounds outward.

[Certify the comparison](numerics.md#decisions) from the supplied binary64 placements. If the bounds leave a possible tie, resolve it exactly when the comparison reduces to a sum of products.

For a sphere distance query, use Geometry's signed gap and both bounds from one evaluation. Retain both bounds for the interval proof even when the pair falls outside the requested range. Preserve the witnesses for a reported breach.

For a spherical wall, negate the signed gap to obtain the inside margin. Negate and swap the bounds. Use the candidate's own bounds when choosing the least margin. Allow a different solid to supply the lower bound for the whole link.

Skip narrowphase, winding or containment tests only when the bound proves the required contact or clearance result. For a clearance request, prove the requested gap within its tolerance even when the surfaces are separated. Check for cloth wholly inside a closed obstacle even when the surfaces never cross.

Reuse a proof only for the same moving surfaces, a covered interval and a gap it proves. Never infer an exact distance from exclusion of contact.

## Placed surfaces and open meshes

Carry local geometry and relative placement through link enclosures, swept bounds, tree queries, wall tests and witness reconstruction, and compare with the same pair near the origin. Choose the sign for separation or containment before subtracting the radius and rounding, preserve both bounds, and apply the strict cutoff before publishing either witness. For compound walls choose the greatest signed margin over individual walls and then the least over balls, comparing exact signed projections when bounds coincide and keeping the first witness on an exact tie. For a convex solid cutting an open mesh use the deepest signed cut against any one face for witnesses, cutoff and proof, and never infer a shortest translation that clears several sheets together. Check passage separately in both orders and report the pair untested when the requested gap plus any opposing growth radius is at most the proof slack; never rule out passage through a sheet from one pose.

The detailed placed-surface and open-mesh procedures are recorded in the JSDoc of `packages/physics/src/internal/clearance/proveClearance.ts` and [the design record](../../../../../.wiki/ci-engine/instruction-moves.md); the physics clearance tests guard them.

## Report the result

Report each collision's pair, time and witnesses.

Mark a pair as untested when its distance or motion bound is unavailable. If the search exhausts its budget without proving clearance or finding a breach, report the unresolved intervals as undecided.

Never drop an active contact or relax a requested tolerance to clear a failure.
