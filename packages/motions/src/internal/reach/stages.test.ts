import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "../reach-placement/IHumanReachTrajectoryGoal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { ITrajectory } from "./ITrajectory";
import { stages } from "./stages";

type Stage = IAutoMovieMotionHumanReach.IStage<string>;

describe("stages", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const instants: Record<string, number> = { open: 1, shut: 2, leave: 3, end: 4 };
  const phases: IAutoMovieMotionHumanPhases<string> = {
    end: 4,
    time: (instant: string): number => instants[instant]!,
  } as unknown as IAutoMovieMotionHumanPhases<string>;
  const here: IAutoMovieVector3 = { x: 0, y: 1, z: 0.4 };

  function goal(x: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side: "right" },
      target: {
        type: "world",
        transform: {
          position: { ...here, x },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
      },
    };
  }

  /** Two strokes 4 cm out from a place and back. */
  function stroke(x: number): Stage {
    return {
      type: "stroke",
      stroke: { type: "between", from: goal(x), to: goal(x + 0.04) },
      effector: goal(x).effector,
      count: 2,
      start: "open",
      end: "shut",
    };
  }

  /** A reader that puts the limb exactly where the goal's world target is. */
  function reader(
    props: Omit<IHumanReachTrajectoryGoal, "bend">,
  ): IAutoMovieResult<HumanReachTrajectoryRead, IAutoMovieMotionError, null> {
    const { target }: IAutoMovieMotionHumanEffectorGoal = props.goal;
    assert.ok(target.type === "world");
    const { position, rotation }: IAutoMovieRigidTransform = target.transform;
    return {
      success: true,
      value: (): IAutoMovieHumanLimbGoal => ({
        point: position,
        bend: here,
        rotation,
        freedom: { type: "fixed" },
      }),
    };
  }

  function plan(list: readonly Stage[]): ReturnType<typeof stages> {
    return stages(
      context,
      { phases, stages: list, back: "end" },
      "right",
      "arm",
      "relaxed",
      here,
      [],
      [],
      reader,
    );
  }

  function at(trajectory: ITrajectory, time: number): IAutoMovieVector3 {
    return trajectory.read(posture, time).point;
  }

  test("joins a stroke to the goals that meet it at its first and last instants", () => {
    const trajectory: ITrajectory = requireMotionValue(plan([
      { type: "goal", goal: goal(0.1), start: "open" },
      stroke(0.1),
      { type: "goal", goal: goal(0.1), start: "shut", end: "leave" },
    ]));
    for (const seam of [1, 2])
      assert.ok(
        AutoMovieCoreVector3.distance(
          at(trajectory, seam - 1e-6),
          at(trajectory, seam + 1e-6),
        ) < 1e-6,
      );
    // The stroke still moves the limb between them.
    assert.ok(at(trajectory, 1.25).x > 0.12);
  });

  test("refuses a stage that opens away from where the one before ends at the same instant", () => {
    for (const list of [
      [stroke(0.1), { type: "goal", goal: goal(0.3), start: "shut", end: "leave" }],
      [{ type: "goal", goal: goal(0.3), start: "open" }, stroke(0.1)],
    ] as Stage[][]) {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(plan(list));
      assert.equal(finding.axis, "stages");
      assert.match(finding.reason, /same instant/);
    }
  });

  test("refuses fixed hands that meet at one point in different turns", () => {
    const turn: IAutoMovieMotionHumanEffectorGoal = {
      ...goal(0.1),
      target: {
        type: "world",
        transform: {
          position: { ...here, x: 0.1 },
          rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(50),
        },
      },
    };
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(plan([
      stroke(0.1),
      { type: "goal", goal: turn, start: "shut", end: "leave" },
    ]));
    assert.match(finding.reason, /degrees/);
    assert.match(finding.reason, /same instant/);
  });

  test("still needs time between two goals and refuses an overlap", () => {
    for (const list of [
      [
        { type: "goal", goal: goal(0.1), start: "open", end: "shut" },
        { type: "goal", goal: goal(0.1), start: "shut", end: "leave" },
      ],
      [{ type: "goal", goal: goal(0.1), start: "open", end: "leave" }, { ...stroke(0.1), start: "shut", end: "end" }],
    ] as Stage[][])
      assert.match(readMotionFinding(plan(list)).reason, /out of clock order/);
  });
});
