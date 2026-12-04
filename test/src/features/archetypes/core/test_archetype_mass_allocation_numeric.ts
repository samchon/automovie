import { test_archetype_mass_allocation_numeric as verify } from "../../../../../packages/archetypes/src/core/test_archetype_mass_allocation_numeric.test";

/**
 * A rounded scalar part mass does not replace its unrounded allocation in a
 * body's intrinsic or parallel-axis inertia contributions.
 *
 * Scenarios:
 * 1. With total mass M=2^-600, a unit cube of share W=2^600 and a concentric
 *    cube of side L=2^300/share1 have intrinsic moments M/3. The large cube's
 *    scalar mass rounds to zero, but its moment contributes M/6. Total mass1
 *    is the ordinary-scale control; both part orders have the same result.
 * 2. Placing that large cube at (L,0,0) adds M to the Y/Z moments. Placing it
 *    at (L,L,L) adds 2M to each diagonal and -M to each cross component.
 *    Their common-centre coordinates are 2^-300 on displaced axes.
 * 3. Shares 2^475:3 and cube sides 1:2^237 produce intrinsic moment 5M/12.
 *    The second scalar mass is 3*2^-1075, rounded to 2*MIN_VALUE, whose use
 *    as an inertia operand would instead give M/2: a 20 percent error.
 * 4. A singleton cube of side2 and exact MIN_VALUE mass remains supported;
 *    its final (2/3)*MIN_VALUE moments round to MIN_VALUE.
 * 5. An implicit volume-density weight must be locally representable before
 *    allocation. Cubes with volumes MIN and 3*MIN at density .5 refuse their
 *    zero/inexact subnormal weights. Exact MIN*1 and 2*MIN*.5 remain valid,
 *    and an explicitly authored zero share still means massless geometry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the authored geometry, mass shares, total mass and range boundaries for scalar allocation and aggregate geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Reads builder properties and public part masses for subnormal allocations, concentric and separated parts, both input orders and malformed local weights. Separate scalar and aggregate observations distinguish rounding at allocation from losing a part's contribution to the centre or tensor.
 * @evidence contracts/development/testing.md#independent-expectations A cube's per-axis inertia is mass times side squared over six. For relative geometry `W = 2^600`, the shared intrinsic term rounds to `M/3` and the parallel-axis term rounds to `M`. The `2^475:3` share fixture approaches `5M/12`. Rescaling observed outputs by their authored magnitude keeps tiny errors observable.
 */
export function test_archetype_mass_allocation_numeric(): void {
  verify();
}
