import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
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
  const shoulder = body.poseResolution.prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.85,
    z: shoulder.z + 0.3,
  };
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: point,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        goal: {
          effector: { type: "hand", side: "right" },
          target,
          align: "contact",
        },
        start: "contact",
        end: "release",
      },
    ],
    start: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, props);
  TestValidator.predicate(
    "the part recruits a root track for the crouch",
    part.tracks.some((track) => track.type === "root"),
  );
  const measured: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target,
      effector: { type: "hand", side: "right" },
    })(phases.time("contact"));
  const across: number = (point.x - shoulder.x) ** 2 + (point.z - shoulder.z) ** 2;
  const drop: number =
    -(point.y - shoulder.y) - Math.sqrt(measured.reach ** 2 - across);
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const atContact = read(
    phases.time("contact"),
    [],
    ["root"],
    context.entry.posture,
  );
  TestValidator.predicate(
    "the root has sunk by the closed-form drop at the contact",
    nclose(
      context.entry.posture.root.y - atContact.root.y,
      drop,
      1e-3,
    ) && nclose(atContact.pitch, context.entry.posture.pitch, 1e-6),
  );
}
