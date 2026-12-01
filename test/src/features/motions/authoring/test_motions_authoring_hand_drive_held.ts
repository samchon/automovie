import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A digit pad follows a held hinge in the wrist frame with one timed drive.
 *
 * Scenarios:
 *
 * 1. The lever moves to 40 degrees, holds, and returns to rest. The digit goal
 *    claims only the holding hand and is independent of sample order.
 * 2. A site that rides no joint is refused as an affordance error.
 */
export async function test_motions_authoring_hand_drive_held(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = {
    subject: "tool",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: [
      testAffordance("joint", "hinge", { x: 0, y: 0, z: 0 }, undefined, {
        travel: 40,
      }),
      testAffordance("lever", "button", { x: 0.05, y: 0, z: 0 }, undefined, {
        rides: "joint",
      }),
      testAffordance("body", "handle", { x: 0, y: 0, z: 0 }),
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
      holds: { right: "tool" },
      carried: { right: prop.frame },
    },
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "squeeze", length: 0.2 },
        { name: "held", length: 0.5 },
        { name: "release", length: 0.2 },
      ],
    });
  function drive(site: string): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanHand.driveHeld(context, {
      phases,
      prop: "tool",
      side: "right",
      by: { digit: "index", site },
      from: "start",
      at: "held",
      until: "release",
      to: "end",
    });
  }
  const part: IAutoMovieMotionHumanAuthoring.IPart = drive("lever");
  const attachment: IAutoMovieMotionHumanAuthoring.IAttachment =
    part.attachments[0]!;
  TestValidator.predicate(
    "the drive follows the lever window",
    attachment.type === "drive" &&
      attachment.articulation === "joint" &&
      nclose(attachment.travel(0), 0, 1e-12) &&
      nclose(attachment.travel(0.1), 20, 1e-12) &&
      nclose(attachment.travel(0.5), 40, 1e-12) &&
      nclose(attachment.travel(0.8), 20, 1e-12) &&
      nclose(attachment.travel(0.9), 0, 1e-12),
  );
  const writer: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
  TestValidator.equals("claims only the digit channel", writer.channels, [
    "rightHand",
  ]);
  function goal(seconds: number): IAutoMovieHumanDigitGoal {
    return writer.write(context.entry.posture, seconds).digits!.rightIndex!;
  }
  const closed: IAutoMovieHumanDigitGoal = goal(0.5);
  const open: IAutoMovieHumanDigitGoal = goal(0);
  TestValidator.predicate(
    "the digit returns in the holding hand's frame",
    closed.on === "rightHand" &&
      closed.contact === true &&
      !vclose(closed.point, open.point, 1e-5) &&
      vclose(goal(0.9).point, open.point, 1e-12) &&
      vclose(goal(0.5).point, closed.point, 1e-12),
  );
  TestValidator.equals(
    "a site that rides nothing refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () => drive("body"))?.axis,
    "by.site",
  );
}
