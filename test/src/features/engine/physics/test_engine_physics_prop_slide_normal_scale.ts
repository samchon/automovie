import {
  AutoMovieEngineGravity,
  type AutoMovieEnginePhysicalProp,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { PhysicalPropSlideFixture } from "../../internal/PhysicalPropSlideFixture";
import { nclose } from "../../internal/nclose";

const { admitted, slide } = PhysicalPropSlideFixture;

/**
 * A transverse slide keeps its direction when the supplied normal is scaled.
 *
 * Scenarios:
 *
 * 1. A plane with equal normal components has grade √2. At twice that
 *    friction, a transverse launch rests at the angle-dependent second.
 * 2. An equal-component normal scaled to 1e308 describes the same plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Gives the plane's grade, the coefficient and the normal scale.
 * @evidence contracts/development/testing.md#behavioral-verification Invokes the public prop slide with the same tangential velocity on two normals of the same direction and reads their rest seconds.
 * @evidence contracts/development/testing.md#independent-expectations The initial speed and downhill component follow from the launch vector. Aghamohammadi and Aghamohammadi equation (20) gives the rest time for both normals.
 */
export function test_engine_physics_prop_slide_normal_scale(): void {
  const speed: number = Math.sqrt(38);
  const along: number = 15 / Math.sqrt(6);
  const pull: number = AutoMovieEngineGravity.STANDARD * Math.sqrt(2 / 3);
  const expected: number = (2 * speed + along) / (3 * pull);
  for (const scale of [1, 1e308]) {
    const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide(
        { x: scale, y: scale, z: scale },
        2 * Math.SQRT2,
        { x: 2, y: -5, z: 3 },
        2,
      ),
    );
    TestValidator.predicate(
      `rest second with normal scale ${scale}: ${plan.rest}`,
      nclose(plan.rest, expected, 1e-12),
    );
  }
}
