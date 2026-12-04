import { test_archetype_fracture_hit as verify } from "../../../../../packages/archetypes/src/core/test_archetype_fracture_hit.test";

/**
 * A hit has nonnegative kinetic energy, and each fragment receives its own
 * finite velocity record.
 *
 * Three equal unit boxes carry total mass 3 kg. Two boxes break off at an
 * authored 5 J threshold, leaving fragment mass 2 kg, so momentum (2,-1,1) kg
 * m/s gives both fragments velocity (1,-0.5,0.5) m/s by p=Mv. Zero momentum is
 * valid. These are authored mechanics inputs, not measured materials.
 *
 * Scenarios:
 *
 * 1. At and below 5 J, valid inputs retain the threshold decision and conserve the
 *    supplied momentum across both fragments.
 * 2. Negative energy is refused even when the object has no fracture or a hit is
 *    subthreshold; an active threshold must be positive, as validateModel
 *    requires.
 * 3. A finite momentum whose velocity over a small fragment mass overflows is
 *    refused rather than exposing infinity.
 * 4. Editing one returned velocity affects neither another fragment, another break
 *    of the same object, nor the caller's original momentum.
 * 5. The common-velocity energy floor p²/(2M) is enforced at its exact binary64
 *    boundary, its adjacent lower energy and overflow-scale inputs.
 * 6. Nonpositive or underflowed piece masses are refused before computing their
 *    mass properties, rather than leaking a generic arithmetic error.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Derives the equal-mass fixture and identifies hit admission, energy thresholds, arithmetic overflow and returned fragment ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Builds breakable and rigid archetypes and calls `broken` with legal and out-of-domain hits. It measures departing momentum, exact energy admission, nonpositive inputs and mutable return isolation.
 * @evidence contracts/development/testing.md#independent-expectations Equal solids divide 3 kg equally. The two departing kilograms have velocity `p/2` and energy `||p||^2/4`. For momentum (2, 0, 0) the exact floor is 1 J and the adjacent lower representable value is `1 - Number.EPSILON / 2`.
 */
export function test_archetype_fracture_hit(): void {
  verify();
}
