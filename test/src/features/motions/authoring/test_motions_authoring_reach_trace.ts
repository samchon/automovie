import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A `trace` stage carries the arm's effector along a path, joined to the goal
 * stage that brings it onto the path's start.
 *
 * On an m-average performer standing facing +Z, the right palm is sent to the
 * start of an L-shaped path (0.15 m along +X, then 0.1 m along +Z) lying in a
 * level frame 0.3 m below and 0.3 m ahead of the right shoulder, settles,
 * traces the path over 1.2 s and returns:
 *
 * 1. The part reports the path's timing defaults (`trace.velocity`,
 *    `trace.acceleration`, `contact.touch`) and the pass's drawn size
 *    (`trace.amplitude`).
 * 2. The palm is on the path's start when the trace opens and on its end, at
 *    the drawn size, when it closes: the end is the start plus the size times
 *    the path's span in the frame's XZ plane, at the start's height. Both
 *    within the 1 cm the planner holds a goal to. During the trace the palm
 *    keeps the preceding goal's downward-facing alignment.
 * 3. A trace window shorter than the path's time-optimal timing is refused
 *    with `parameter` on `stages[1].until`.
 * 4. A trace with no effector on it and no goal stage before it is refused
 *    with `parameter` on `stages[0].effector`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reported defaults, the path's two ends and the two refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes Reach.arm's part into an act and reads the palm off the plan's posture by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The ends are the path's own points scaled by the size the part reports, read from the resolved hand frame, never from the owner's goal.
 */
export async function test_motions_authoring_reach_trace(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = laid(context, 1.2);
  const shoulder: IAutoMovieVector3 = poseBones(body, context.entry.pose).get(
    "rightUpperArm",
  )!.worldPosition;
  const origin: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.3,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: origin, rotation: AutoMovieEngineQuaternion.identity() },
  };
  const path: IAutoMovieMotionHumanTrace.IPath = {
    type: "polyline",
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0.15, y: 0, z: 0 },
      { x: 0.15, y: 0, z: 0.1 },
    ],
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        goal: {
          effector: { type: "hand", side: "right" },
          target: AutoMovieMotionHumanTrace.start(context, { path, frame }),
          align: "contact",
        },
        at: "settle",
      },
      { type: "trace", path, frame, at: "trace", until: "back" },
    ],
    from: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, props);
  const size: number | undefined = (part.variations ?? []).find(
    (use) => use.key === "trace.amplitude",
  )?.value;
  TestValidator.predicate(
    "the part reports the path's timing defaults and the pass's size",
    ["trace.velocity", "trace.acceleration", "contact.touch"].every((key) =>
      part.defaults.some((use) => use.key === key),
    ) && size !== undefined,
  );

  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  function palm(seconds: number): IAutoMovieMotionHumanHand.IFrame {
    return HumanHand.frame(
      body,
      poseBones(body, resolveHumanPosture(body, plan.posture(seconds)).pose),
      "right",
      "palm",
      "relaxed",
    );
  }
  const last: IAutoMovieVector3 = path.points[path.points.length - 1]!;
  const end: IAutoMovieVector3 = {
    x: origin.x + size! * last.x,
    y: origin.y,
    z: origin.z + size! * last.z,
  };
  TestValidator.predicate(
    "the palm is on the path's start when the trace opens and on its drawn end when it closes",
    AutoMovieEngineVector3.distance(palm(phases.at("trace")).point, origin) < 0.01 &&
      AutoMovieEngineVector3.distance(palm(phases.at("back")).point, end) < 0.01,
  );
  TestValidator.predicate(
    "the trace inherits the preceding goal's palm-down alignment",
    palm((phases.at("trace") + phases.at("back")) / 2).normal.y < -0.8,
  );

  const hurried = laid(context, 0.02);
  TestValidator.predicate(
    "a window shorter than the path's timing is refused",
    refused(
      () =>
        AutoMovieMotionHumanReach.arm(context, { ...props, phases: hurried }),
      "parameter",
      "stages[1].until",
    ),
  );
  TestValidator.predicate(
    "a trace with no effector is refused",
    refused(
      () =>
        AutoMovieMotionHumanReach.arm(context, {
          ...props,
          stages: [{ type: "trace", path, frame, at: "trace", until: "back" }],
        }),
      "parameter",
      "stages[0].effector",
    ),
  );
}

/*
 * The act's phases, each held at its authored length: the reach onto the
 * path, a settle, the trace over `trace` seconds and the return.
 */
function laid(
  context: IAutoMovieMotionHumanActionContext,
  trace: number,
): IAutoMovieMotionHumanPhases<
  "reach" | "settle" | "trace" | "back" | "start" | "end"
> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 0.6, fixed: true, event: false },
      { name: "settle", length: 0.1, fixed: true },
      { name: "trace", length: trace, fixed: true },
      { name: "back", length: 0.6, fixed: true },
    ],
  });
}

function refused(run: () => unknown, kind: string, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === kind &&
      error.axis === axis
    );
  }
}
