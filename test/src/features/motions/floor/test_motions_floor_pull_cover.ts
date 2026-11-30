import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPullCover,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { lieDownPoses } from "../../../../../packages/motions/src/compose/floor/lieDownPoses";
import { pullCover } from "../../../../../packages/motions/src/floor/internal/pullCover";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Check who a cover is drawn over, how both hands gather it, and that the
 * plan reads the same in any order.
 *
 * Scenarios:
 *
 * 1. A body lying on its back draws the cover up: each hand opens a grip
 *    window on the cover from `ready` to `relax`, the two windows equal.
 * 2. Pushing it off keeps the same windows.
 * 3. A body lying face down is refused on `base`.
 * 4. The plan's postures read forward and in a shuffled order are identical.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the lying requirement, the gathering windows and the read order.
 * @evidence contracts/development/testing.md#behavioral-verification The checks read the composed plan's contact windows, events and postures and the law's refusal.
 * @evidence contracts/development/testing.md#independent-expectations The windows are expected at the plan's own `ready` and `relax` shares, and a face-down body is refused because its sternum lies below its back.
 */
export async function test_motions_floor_pull_cover(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function lying(turn: number): IAutoMovieMotionHumanPosture {
    return {
      ...lieDownPoses.POSES.supine,
      ...AutoMovieMotionHumanPose.lying({ yaw: 0, turn }),
      root: { x: 0, y: 0.12, z: 0 },
      limbs: {},
    };
  }
  function planned(
    entry: IAutoMovieMotionHumanPosture,
    off?: boolean,
  ): IAutoMovieMotionHumanActionPlan {
    return pullCover.plan(
      motionActionContext<IAutoMovieMotionHumanPullCover>(
        body,
        { prop: "cover", ...(off === undefined ? {} : { off }) },
        { posture: entry, base: { kind: "lying" } },
      ),
    );
  }
  function share(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
    return plan.events.find((event) => event.name === name)!.share;
  }
  function gathers(plan: IAutoMovieMotionHumanActionPlan): boolean {
    const windows: IAutoMovieMotionHumanContactWindow[] = plan.contacts.filter(
      (window: IAutoMovieMotionHumanContactWindow): boolean =>
        window.kind === "grip" &&
        window.support.kind === "prop" &&
        window.support.subject === "cover",
    );
    return (
      windows.length === 2 &&
      ["leftHand", "rightHand"].every((part: string): boolean =>
        windows.some(
          (window: IAutoMovieMotionHumanContactWindow): boolean =>
            window.part === part &&
            window.from === share(plan, "ready") &&
            window.to === share(plan, "relax"),
        ),
      )
    );
  }

  const up: IAutoMovieMotionHumanActionPlan = planned(lying(0));
  TestValidator.predicate("both hands gather the cover drawn up", gathers(up));
  TestValidator.predicate(
    "both hands gather the cover pushed off",
    gathers(planned(lying(0), true)),
  );

  let refused: boolean = false;
  try {
    planned(lying(180));
  } catch (error: unknown) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "base" &&
      error.axis === "base";
  }
  TestValidator.predicate("a body face down is refused", refused);

  const seconds: number[] = Array.from(
    { length: 10 },
    (_: unknown, i: number): number => (up.duration * i) / 9,
  );
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(up.posture(s)),
  );
  const shuffled: string[] = new Array<string>(seconds.length);
  for (let i: number = 0; i < seconds.length; ++i) {
    const j: number = (i * 7) % seconds.length;
    shuffled[j] = JSON.stringify(up.posture(seconds[j]!));
  }
  TestValidator.equals("postures read in any order agree", shuffled, forward);
}
