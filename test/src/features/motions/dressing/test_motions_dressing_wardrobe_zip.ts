import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieMotionPropDrive,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDress,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Drive a real jacket's slider to its declared stop.
 *
 * Scenarios:
 *
 * 1. The right hand takes the zipper at its lower stop and ends the drive at the
 *    jacket's upper stop. The drive starts at `zipHeld` and ends at
 *    `strokeEnd`.
 * 2. A replay with the same seed keeps the timing and the mechanism's ends.
 */
export async function test_motions_dressing_wardrobe_zip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    AutoMovieArchetypeStageJacket.create({ zipTravel: 0.2 }),
    { at: { x: -0.2, y: 1.25, z: 0.25 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe> =
    motionActionContext(
      body,
      { kind: "closeZip", prop: jacket.subject, side: "right" },
      { props: [jacket] },
    );
  function check(): number {
    const plan: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanDress.wardrobe.plan(context);
    const drive: IAutoMovieMotionPropDrive | undefined = plan.drives?.[0];
    const start: number | undefined = plan.events.find(
      (e) => e.name === "zipHeld",
    )?.share;
    const end: number | undefined = plan.events.find(
      (e) => e.name === "strokeEnd",
    )?.share;
    TestValidator.predicate(
      "the jacket's zipper moves between its stops at the contact instants",
      drive !== undefined &&
        drive.prop === jacket.subject &&
        drive.articulation === "zip" &&
        drive.from === start &&
        drive.to === end &&
        nclose(drive.travel(drive.from * plan.duration), 0) &&
        nclose(drive.travel(drive.to * plan.duration), 0.2),
    );
    return plan.duration;
  }
  TestValidator.predicate("the same seed replays", nclose(check(), check()));
}
