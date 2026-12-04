import { test_engine_geometry_model_crossings as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_model_crossings.test";

/**
 * `measureModelCrossings` lists the pairs of a model's parts that pass through
 * each other, where their transforms place them, and with `withinParts` also a
 * part crossing itself; touching is not crossing.
 *
 * Fixture: the floor (0,0,0), (1,0,0), (0,1,0); a blade through its interior;
 * the blade lifted to z 1..2 (`above`); a hinge sharing the floor's edge; a fan
 * sharing one corner; a flat triangle overlapping the floor in its plane.
 *
 * Scenarios:
 *
 * 1. Floor and blade: one entry with one triangle each way; floor and above: none;
 *    of floor, above and blade only floor-blade; floor and a corner triangle
 *    whose bounds only overlap: none.
 * 2. A primitive (non-mesh) part between them is skipped; one part or none reports
 *    nothing.
 * 3. A coplanar overlap counts one triangle each way, coplanar 2.
 * 4. Above lowered 1.5 crosses the floor; the blade raised 5 does not.
 * 5. One part holding floor and blade: with `withinParts` a self entry (2, 2,
 *    coplanar 0), without it nothing; floor, hinge and fan in one part touch
 *    only; floor and the flat overlap in one part count coplanar 2; a self
 *    entry precedes its part's pairs; a single triangle never crosses itself.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names between-part and self crossings, transforms, contact-only cases, coplanarity and skipped primitive parts.
 * @evidence contracts/development/testing.md#behavioral-verification Measures several literal model part configurations, reading pair order, exact counts and changes after placement.
 * @evidence contracts/development/testing.md#independent-expectations A blade crosses its known floor plane through the triangle interior. Raised geometry, hinges and shared corners do not pierce it. The flat overlapping face supplies the distinct coplanar case.
 */
export function test_engine_geometry_model_crossings(): void {
  verify();
}
