import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDunk,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { dunk } from "../../../../../packages/motions/src/sport/internal/dunk";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The dunk refuses its parameters before it reads the hoop or the body.
 *
 * On a trained m-average performer at the origin:
 *
 * 1. A take-off foot with a jump stop is refused on `takeoff`: a jump stop
 *    leaves off both feet.
 * 2. A hang shorter than a slap (0.1 s) is refused on `hang`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each parameter refusal and its bound.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law and reads the typed refusal's kind and axis.
 * @evidence contracts/development/testing.md#independent-expectations The expected axes are the contract's documented refusals.
 */
export async function test_motions_sport_dunk_refusals(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const plan = (params: IAutoMovieMotionHumanDunk.IParams) => (): unknown => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDunk.IParams> =
      motionActionContext(body, params);
    return dunk.plan(context);
  };
  const axis = (task: () => unknown): readonly [string, string] | null => {
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      task,
    );
    return caught === null ? null : [caught.kind, caught.axis];
  };
  TestValidator.equals(
    "a jump stop's take-off foot and a hang below a slap are refused",
    [
      axis(plan({ ball: "ball", hoop: "hoop", takeoff: "left" })),
      axis(plan({ ball: "ball", hoop: "hoop", hang: 0.05 })),
    ],
    [
      ["parameter", "takeoff"],
      ["parameter", "hang"],
    ],
  );
}
