import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IToolGripPose } from "./IToolGripPose";
import type { IToolWork } from "./IToolWork";
import { prepareToolKnotBend } from "./prepareToolKnotBend";
import { prepareToolKnots } from "./prepareToolKnots";
import { prepareUseToolCycle } from "./prepareUseToolCycle";
import { prepareUseToolTarget } from "./prepareUseToolTarget";
import { useToolPose } from "./useToolPose";

describe("prepareToolKnotBend", () => {
  test("solves five saw slopes and four knots in eight bend calls", () => {
    const saw: ISaw = prepareSaw(true);
    assert.equal(saw.calls.slopes, 5);
    assert.equal(saw.calls.knots, 3);

    // Reading the target samples the prepared knots; it solves nothing.
    for (const t of [0, 0.5, 1.25, 2.75, 3.5, 2.75, 1.25, 0.5, 0, 3.5])
      saw.target(POSTURE, t);
    assert.equal(saw.calls.slopes + saw.calls.knots, 8);
  });

  test("solves the contact knot again when no slope bend is retained", () => {
    const saw: ISaw = prepareSaw(false);
    assert.equal(saw.calls.slopes, 5);
    assert.equal(saw.calls.knots, 4);
  });

  test("gives the retained bend exactly the bend a fresh contact solve gives", () => {
    const reused: ISaw = prepareSaw(true);
    const solved: ISaw = prepareSaw(false);
    for (const t of [0, 0.5, 1, 1.25, 2.75, 3, 3.5])
      assert.deepStrictEqual(
        reused.target(POSTURE, t),
        solved.target(POSTURE, t),
        `t=${t}`,
      );
  });

  test("solves again for a goal that differs only in signed zero, or past the first knot", () => {
    const calls: ICalls = { slopes: 0, knots: 0 };
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const bend: IAutoMovieVector3 = { x: 9, y: 9, z: 9 };
    const knot = prepareToolKnotBend(goalAt, counting(calls, "knots"), {
      point: { x: 0, y: 1, z: 0.4 },
      rotation,
      bend,
    });
    assert.equal(knot({ grip: { x: 0, y: 1, z: 0.4 }, rotation }, true), bend);
    assert.equal(calls.knots, 0);
    assert.notEqual(knot({ grip: { x: -0, y: 1, z: 0.4 }, rotation }, true), bend);
    assert.equal(calls.knots, 1);
    assert.notEqual(knot({ grip: { x: 0, y: 1, z: 0.4 }, rotation }, false), bend);
    assert.equal(calls.knots, 2);
  });
});

interface ICalls {
  slopes: number;
  knots: number;
}

interface ISaw {
  calls: ICalls;
  target: ReturnType<typeof prepareUseToolTarget>;
}

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * A three-stroke saw composed as the tool planner composes it: the slopes
 * ranked by strain, then the cycle's four knots, each bend counted where it
 * is solved. `retain` keeps the winning slope's bend for the contact knot.
 */
function prepareSaw(retain: boolean): ISaw {
  const calls: ICalls = { slopes: 0, knots: 0 };
  const slopeBend = counting(calls, "slopes");
  const { pose, fit } = useToolPose({
    kind: "saw",
    posed,
    forward: FORWARD,
    down: { x: 0, y: -1, z: 0 },
    up: UP,
    fit: (work: IToolWork) => {
      const goal: IToolBendGoal = goalAt(work);
      return { ...goal, bend: slopeBend(goal), strain: Math.abs(goal.point.y - 1.05) };
    },
  });
  const cycle = prepareUseToolCycle({
    kind: "saw",
    turn: undefined,
    pose,
    m: { forearm: 0.25 },
    work: { on: pose.grip, radius: 0 },
    forward: FORWARD,
    left: { x: 1, y: 0, z: 0 },
  });
  const bend = prepareToolKnotBend(goalAt, counting(calls, "knots"), retain ? fit : undefined);
  const target = prepareUseToolTarget({
    cycle,
    amplitude: (): number => 1,
    ready: 0.5,
    recover: 3.5,
    ...prepareToolKnots(cycle, bend),
    phaseAt: (t: number): number => (Math.min(Math.max(t, 0.5), 3.5) - 0.5) % 1,
  });
  return { calls, target };
}

/** The saw held along `axis`, its grip a fixed reach from the shoulder. */
function posed(axis: IAutoMovieVector3): IToolWork {
  return {
    axis,
    grip: { x: 0.4 + 0.2 * axis.x, y: 1.1 + 0.2 * axis.y, z: 0.3 + 0.2 * axis.z },
    rotation: { x: 0, y: 0.1, z: 0, w: Math.sqrt(0.99) },
  };
}

/** A wrist goal: its place and rotation. */
interface IToolBendGoal {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/** The goal recomposed from a grip, as the planner recomposes it per call. */
function goalAt(pose: IToolGripPose): IToolBendGoal {
  return { point: { ...pose.grip }, rotation: { ...pose.rotation } };
}

/** A bend solve that counts its calls under `key`. */
function counting(
  calls: ICalls,
  key: keyof ICalls,
): (goal: IToolBendGoal) => IAutoMovieVector3 {
  return ({ point }: IToolBendGoal): IAutoMovieVector3 => {
    ++calls[key];
    return { x: point.x + 0.1, y: point.y - 0.3, z: point.z - 0.05 };
  };
}
