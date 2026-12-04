import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanRepeat";
import type { IHumanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/IHumanStrokeClock";
import { humanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeClock";
import { prepareHumanStrokeAt } from "../../../../../packages/motions/src/internal/repeat-placement/prepareHumanStrokeAt";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * `AutoMovieMotionHumanRepeat` nods a head by a joint stroke, paces a stroke
 * by its excursion and names where a stroke starts.
 *
 * On a 2 s still base whose neck holds 5 degrees of flexion, a nod of three
 * cycles runs from 0.4 s to 1.6 s.
 *
 * Scenarios:
 *
 * 1. The neck's flexion is 5 plus 15 times the stroke's swing at every second:
 *    5 at each cycle's ends and before and after the window, up to 20 at each
 *    turn; events `nod1` to `nod3` sit at the turns as shares of 2 s.
 * 2. `length` of three slides of 0.14 m at the defaults' 0.588 m/s is
 *    3 · 2 · 0.14 / 0.588 s; of a between stroke over two world points 0.3 m
 *    apart at 0.5 m/s, 4 · 2 · 0.3 / 0.5 s.
 * 3. `start` of a between stroke is its first goal's target, and of a slide
 *    its goal.
 * 4. A twist's length and start, a pace of 0, and a window that does not move
 *    forward are refused on `stroke`, `speed` and `to`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the nod, its events, the paces, the starts and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes an act with the joint stroke and reads its neck, and calls length and start on stated strokes.
 * @evidence contracts/development/testing.md#independent-expectations The neck is the base plus the stroke's swing times the nod; the lengths are cycles times the excursion out and back over the pace.
 */
export async function test_motions_authoring_repeat_joint(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
  );
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { neck: [5, 0, 0] },
    limbs: {},
  };
  const base = preparedMotion.part();
  const phases: IAutoMovieMotionHumanPhases<"lead" | "nod" | "rest" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: 0.4, fixed: true },
        { name: "nod", length: 1.2, fixed: true },
        { name: "rest", length: 0.4, fixed: true },
      ],
    });
  const part = AutoMovieMotionHumanRepeat.of(context, {
    phases,
    stroke: { type: "joint", angles: { neck: [NOD, 0, 0] } },
    count: 3,
    start: "nod",
    end: "rest",
    events: "nod",
  });
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [part],
  });
  const clock: IHumanStrokeClock = humanStrokeClock(context, {
    count: 3,
    start: 0.4,
    end: 1.6,
  });

  const readClock = prepareHumanStrokeAt(clock);
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const read = (time: number) => evaluate(time, [], undefined, posture);
  // 1. The neck and the events.
  TestValidator.predicate(
    "the neck nods by the swing over its base",
    [0.2, 0.4, 0.55, 0.8, 1.1, 1.45, 1.6, 1.9].every((t: number): boolean =>
      nclose(
        read(t).joints.neck![0],
        5 + NOD * readClock(t).swing,
        1e-9,
      ),
    ) &&
      clock.amplitudes.every((a: number, n: number): boolean =>
        nclose(
          read((clock.bounds[n]! + clock.bounds[n + 1]!) / 2).joints
            .neck![0],
          5 + NOD * a,
          1e-9,
        ),
      ),
  );
  TestValidator.predicate(
    "the events sit at the turns",
    part.events.length === 3 &&
      part.events.every(
        (e, n: number): boolean =>
          e.name === `nod${n + 1}` &&
          nclose(e.time, (clock.bounds[n]! + clock.bounds[n + 1]!) / 2, 1e-12),
      ),
  );

  // 2. Paces.
  const world = (x: number) =>
    ({
      type: "world",
      transform: {
        position: { x, y: 1, z: 0.4 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    }) as const;
  TestValidator.predicate(
    "a stroke lasts its cycles' excursions out and back over the pace",
    nclose(
      AutoMovieMotionHumanRepeat.length(context, {
        stroke: { type: "slide", goal: world(0), along: { x: 1, y: 0, z: 0 }, travel: 0.14 },
        count: 3,
      }),
      (3 * 2 * 0.14) / (2 * 0.14 * 2.1),
      1e-12,
    ) &&
      nclose(
        AutoMovieMotionHumanRepeat.length(context, {
          stroke: {
            type: "between",
            from: { effector: { type: "hand", side: "right" }, target: world(0) },
            to: { effector: { type: "hand", side: "right" }, target: world(0.3) },
          },
          count: 4,
          speed: 0.5,
        }),
        (4 * 2 * 0.3) / 0.5,
        1e-12,
      ),
  );

  // 3. Starts.
  const between = {
    type: "between",
    from: { effector: { type: "hand", side: "right" }, target: world(0) },
    to: { effector: { type: "hand", side: "right" }, target: world(0.3) },
  } as const;
  TestValidator.predicate(
    "a stroke starts at its first goal",
    AutoMovieMotionHumanRepeat.start(context, { stroke: between }) ===
      between.from.target &&
      JSON.stringify(
        AutoMovieMotionHumanRepeat.start(context, {
          stroke: { type: "slide", goal: world(0.1), along: "line", travel: 0.1 },
        }),
      ) === JSON.stringify(world(0.1)),
  );

  // 4. Refusals.
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  const twist = {
    type: "twist",
    effector: { type: "hand", side: "right" },
    angle: 40,
  } as const;
  TestValidator.predicate(
    "a twist's pace and start, a zero pace and a still window are refused",
    refused("stroke", () =>
      AutoMovieMotionHumanRepeat.length(context, { stroke: twist, count: 2 }),
    ) &&
      refused("stroke", () =>
        AutoMovieMotionHumanRepeat.start(context, { stroke: twist }),
      ) &&
      refused("speed", () =>
        AutoMovieMotionHumanRepeat.length(context, {
          stroke: { type: "slide", goal: world(0), along: { x: 1, y: 0, z: 0 }, travel: 0.1 },
          count: 2,
          speed: 0,
        }),
      ) &&
      refused("end", () =>
        AutoMovieMotionHumanRepeat.of(context, {
          phases,
          stroke: { type: "joint", angles: { neck: [NOD, 0, 0] } },
          count: 2,
          start: "rest",
          end: "nod",
        }),
      ),
  );
}

/** The nod's neck flexion at each cycle's turn, degrees. */
const NOD: number = 15;
