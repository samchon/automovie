import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRepeat } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanRepeat";
import type { IHumanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/IHumanStrokeClock";
import { humanStrokeArm } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeArm";
import { humanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeClock";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";

/** The window: three cycles from 0.5 s to 6.5 s. */
const AT: number = 0.5;
const UNTIL: number = 6.5;
const COUNT: number = 3;

/** The frame's origin, world metres. */
const ORIGIN: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.4 };

/** A 10 cm square in the frame's XZ plane, left open: the stroke closes it. */
const SQUARE: readonly IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0.1, y: 0, z: 0 },
  { x: 0.1, y: 0, z: 0.1 },
  { x: 0, y: 0, z: 0.1 },
];

/**
 * A repeated trace stroke (`AutoMovieMotionHumanRepeat.of` with a `trace`
 * stroke): each cycle runs the closed path once, scaled about its first point
 * by the cycle's amplitude.
 *
 * Scenarios, over a reader that places the wrist on each goal's origin:
 *
 * 1. At every cycle's bounds the wrist is on the path's first point, and it
 *    rests there: the central difference of the wrist across each bound, at a
 *    millisecond step, is under 1 mm/s (the minimum-jerk timing starts and
 *    ends each piece at rest, so the rate there is O(step²)).
 * 2. Every cycle draws the same shape: at one share of two cycles, the
 *    wrist's offset from the first point divided by that cycle's amplitude is
 *    the same vector, and it stays in the frame's XZ plane.
 * 3. The path rides its frame: in a frame turned 90° about +Y, the offset is
 *    the world frame's turned by the same rotation.
 * 4. `start` is the frame's origin plus the first point; `length` at a slow
 *    pace is the closed square's 0.4 m perimeter over the pace for each
 *    cycle, and at a fast pace never less than the timing the stroke itself
 *    fits (a window that long is not refused).
 * 5. A window too short for the path's timing is refused on `until`.
 * 6. A stroke prepared again and read in reverse order reads the same.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the rest at the bounds, the shape, the frame, the length and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares trace strokes through the generator and the public Repeat members on a performer's context.
 * @evidence contracts/development/testing.md#independent-expectations The expected start is composed by hand, the perimeter is the square's, the turned offset is the rotation applied by hand, and rest is a finite difference.
 */
export async function test_motions_authoring_repeat_trace(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = {
    ...motionActionContext(body, {}),
    skill: humanSkillResolve({ type: "level", level: "novice" }, "unit"),
  };
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const reader =
    (goal: IAutoMovieMotionHumanEffectorGoal) =>
    (_posture: IAutoMovieMotionHumanPosture, seconds: number): IAutoMovieHumanLimbGoal => {
      const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, { target: goal.target })(
        seconds,
      ).position;
      return { point, bend: { x: point.x, y: point.y - 0.3, z: point.z } };
    };
  const frameAt = (rotation: IAutoMovieQuaternion): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position: ORIGIN, rotation },
  });
  const strokeIn = (
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanRepeatTrace => ({
    type: "trace",
    effector: { type: "hand", side: "right" },
    path: { type: "polyline", points: SQUARE },
    frame: frameAt(rotation),
  });
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    90,
  );
  const prepare = (rotation: IAutoMovieQuaternion, until: number = UNTIL) =>
    humanStrokeArm(context, {
      stroke: strokeIn(rotation),
      count: COUNT,
      start: AT,
      end: until,
      reader,
    });
  const straight = prepare(identity);
  const turned = prepare(turn);
  const clock: IHumanStrokeClock = humanStrokeClock(context, {
    count: COUNT,
    start: AT,
    end: UNTIL,
  });
  const wrist = (stroked: typeof straight, t: number): IAutoMovieVector3 =>
    stroked.hold.read(posture, t).point;

  // 1. On the first point, at rest, at every bound.
  const h: number = 1e-3;
  TestValidator.predicate(
    "the wrist rests on the first point at every cycle's bounds",
    clock.bounds.every(
      (b: number): boolean =>
        vclose(wrist(straight, b), ORIGIN, 1e-12) &&
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              wrist(straight, b + h),
              wrist(straight, b - h),
            ),
            1 / (2 * h),
          ),
        ) < 1e-3,
    ),
  );

  // 2. One shape, scaled per cycle, in the frame's plane.
  const offset = (stroked: typeof straight, n: number, share: number) => {
    const t: number =
      clock.bounds[n]! + (clock.bounds[n + 1]! - clock.bounds[n]!) * share;
    return AutoMovieEngineVector3.subtract(wrist(stroked, t), ORIGIN);
  };
  TestValidator.predicate(
    "every cycle draws one shape scaled by its amplitude",
    [0.2, 0.45, 0.8].every((share: number): boolean => {
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        offset(straight, 0, share),
        1 / clock.amplitudes[0]!,
      );
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        offset(straight, 2, share),
        1 / clock.amplitudes[2]!,
      );
      return (
        vclose(a, b, 1e-9) &&
        nclose(a.y, 0, 1e-12) &&
        AutoMovieEngineVector3.length(a) > 1e-3
      );
    }),
  );

  // 3. The frame turns the path.
  TestValidator.predicate(
    "the path rides its frame",
    [0.3, 0.6].every((share: number): boolean =>
      vclose(
        offset(turned, 1, share),
        AutoMovieEngineQuaternion.rotateVector(turn, offset(straight, 1, share)),
        1e-9,
      ),
    ),
  );

  // 4. Start and length.
  const stroke: IAutoMovieMotionHumanRepeatTrace = strokeIn(identity);
  const slow: number = 0.01;
  const fast: number = AutoMovieMotionHumanRepeat.length(context, {
    stroke,
    count: COUNT,
    speed: 100,
  });
  TestValidator.predicate(
    "a trace starts at its first point and is paced by its closed perimeter",
    vclose(
      AutoMovieMotionHumanFrame.prepareAt(context, { target: AutoMovieMotionHumanRepeat.start(context, { stroke }) })(0).position,
      ORIGIN,
      1e-12,
    ) &&
      nclose(
        AutoMovieMotionHumanRepeat.length(context, {
          stroke,
          count: COUNT,
          speed: slow,
        }),
        (COUNT * 0.4) / slow,
        1e-9,
      ) &&
      fast > 0 &&
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        prepare(identity, AT + fast),
      ) === null,
  );

  // 6. Order independence.
  const times: number[] = [0.7, 1.9, 3.3, 4.1, 6.2];
  const forward: string[] = times.map((t: number) =>
    JSON.stringify(straight.hold.read(posture, t)),
  );
  const again = prepare(identity);
  const backward: string[] = [...times]
    .reverse()
    .map((t: number) => JSON.stringify(again.hold.read(posture, t)))
    .reverse();
  TestValidator.equals("reads do not depend on order", backward, forward);

  // 5. Too short a window.
  TestValidator.predicate(
    "a window shorter than the path's timing is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      prepare(identity, AT + fast / 2),
    )?.axis === "until",
  );
}
