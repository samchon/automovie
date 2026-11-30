import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { look } from "../../../../../packages/motions/src/everyday/internal/look";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * An uncued look is admitted inside the attended field, its 60 degree edges
 * included, and refused on `cue` past them; a cue admits the wider turn.
 *
 * Scenarios, on a standing performer at the origin facing +Z, with targets
 * on a 2 m circle at eye height:
 *
 * 1. Uncued targets 50 degrees to either side of the root plan.
 * 2. Uncued targets 70 degrees to either side are refused on `cue`.
 * 3. The 70 degree targets cued by sight and by a signal plan.
 *
 * The bearings are set from the root, 10 degrees inside and outside the 60
 * degree edge, since the law measures the yaw from the eyes' midpoint, which
 * stands about a tenth of a metre ahead of the root: at 2 m that adds up to
 * about 3 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the field's edges, the refusal axis and the cues that admit a wider turn.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the look law for targets at each side of the field's edge and reads its refusal.
 * @evidence contracts/development/testing.md#independent-expectations The targets' bearings are set by hand on either side of the law's stated 60 degree half field.
 */
export async function test_motions_everyday_look(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const eye: number = body.measure.stature * 0.94;
  function target(degrees: number): IAutoMovieMotionHumanLook.IParams["target"] {
    const radians: number = (degrees * Math.PI) / 180;
    return {
      kind: "point",
      at: { x: 2 * Math.sin(radians), y: eye, z: 2 * Math.cos(radians) },
      frame: "world",
    };
  }
  function refusal(params: IAutoMovieMotionHumanLook.IParams): string | null {
    try {
      look.plan(motionActionContext(body, params, { seed: "look" }));
      return null;
    } catch (error: unknown) {
      return error instanceof AutoMovieMotionHumanRefusal ? error.axis : "other";
    }
  }
  for (const degrees of [-50, 50])
    TestValidator.equals(
      `uncued at ${degrees} degrees`,
      refusal({ target: target(degrees) }),
      null,
    );
  for (const degrees of [-70, 70]) {
    TestValidator.equals(
      `uncued at ${degrees} degrees`,
      refusal({ target: target(degrees) }),
      "cue",
    );
    for (const cue of ["seen", "signal"] as const)
      TestValidator.equals(
        `cued by ${cue} at ${degrees} degrees`,
        refusal({ target: target(degrees), cue }),
        null,
      );
  }
}
