import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The default recourse ladder lowers the body for a goal below the shoulder
 * and beyond the arm: the least upright crouch that sinks the shoulder within
 * reach, recruited from the reach's start and held to the return.
 *
 * On an m-average performer standing facing +Z, the right palm is sent to a
 * point 0.85 m below and 0.3 m ahead of the right shoulder, beyond the arm's
 * reach within its margin (`Reach.measure`), with the ladder left to the
 * default:
 *
 * 1. The part adds a crouch on the root, the trunk and the legs, and lists no
 *    lean: `lower` is the default ladder's first rung and closes the gap.
 * 2. The act's root at the contact has sunk by the closed-form drop: with the
 *    target's horizontal offset `h` and height `v_y` from the shoulder and the
 *    reach `R`, `d = -v_y - sqrt(R^2 - h^2)`, within 1 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the recruited crouch and its closed-form depth.
 * @evidence contracts/development/testing.md#behavioral-verification Composes Reach.arm's part into an act and reads the root off the plan's posture.
 * @evidence contracts/development/testing.md#independent-expectations The drop is the circle's closed form on the shoulder, the target and the measured reach, not a recorded value.
 */
export async function test_motions_authoring_reach_recourse_lower(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.8,
    hold: 0.5,
    release: 0.8,
  });
  const shoulder: IAutoMovieVector3 = poseBones(body, context.entry.pose).get(
    "rightUpperArm",
  )!.worldPosition;
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.85,
    z: shoulder.z + 0.3,
  };
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: point, rotation: AutoMovieEngineQuaternion.identity() },
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        goal: { effector: { type: "hand", side: "right" }, target, align: "contact" },
        at: "contact",
        until: "release",
      },
    ],
    from: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, props);
  TestValidator.predicate(
    "the part adds a crouch and lists no lean",
    part.leans.length === 0 &&
      part.primitives.some((primitive) => primitive.channels.includes("root")),
  );
  const measured: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightArm",
      side: "right",
      target,
      seconds: phases.at("contact"),
      effector: { type: "hand", side: "right" },
    });
  const across: number = (point.x - shoulder.x) ** 2 + (point.z - shoulder.z) ** 2;
  const drop: number =
    -(point.y - shoulder.y) - Math.sqrt(measured.reach ** 2 - across);
  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  TestValidator.predicate(
    "the root has sunk by the closed-form drop at the contact",
    nclose(
      context.entry.posture.root.y - plan.posture(phases.at("contact")).root.y,
      drop,
      1e-3,
    ),
  );
}
