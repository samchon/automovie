import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeatBetween,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../../../../../packages/motions/src/internal/seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import type { IHumanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/IHumanStrokeClock";
import { humanStrokeArm } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeArm";
import { humanStrokeClock } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeClock";
import { humanStrokeDecisive } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeDecisive";
import { humanStrokeSide } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeSide";
import { prepareHumanStrokeAt } from "../../../../../packages/motions/src/internal/repeat-placement/prepareHumanStrokeAt";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";

/** The window: four cycles from 0.5 s to 2.5 s. */
const AT: number = 0.5;
const UNTIL: number = 2.5;
const COUNT: number = 4;

/** The between stroke's two world points, metres. */
const A: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.4 };
const B: IAutoMovieVector3 = { x: -0.1, y: 1.3, z: 0.45 };

/**
 * The stroke generator behind `AutoMovieMotionHumanRepeat.of` and the reach
 * stroke stage: its clock, its swing, its varied cycles and its arm path.
 *
 * Scenarios:
 *
 * 1. The cycles fill the window exactly, in order, and each swings out and
 *    back: 0 at its ends, its amplitude at its middle, the minimum-jerk share
 *    of each half between.
 * 2. Every amplitude lies in (0, 1]: the scatter only shortens the stroke,
 *    within the draw's truncation times the skill's coefficient of variation
 *    (12 % for a novice, 3 % for an elite); over 40 cycles the elite's stay
 *    nearer the nominal stroke than the novice's.
 * 3. The `sine2` envelope scales cycle n by sin²(π(n + ½)/count).
 * 4. A between stroke over a reader that places the wrist on each target's
 *    origin moves the wrist from A toward B by each cycle's swing; a slide
 *    along +X of a world goal by 0.14 m moves it along that line.
 * 5. Events `cut<n>` (n from 1) lie at each cycle's turn, and at its end for a
 *    pivot.
 * 6. The same occurrence draws the same cycles whatever the order seconds are
 *    read in.
 * 7. A count of 2.5 or 0 is refused on `count`, a window that does not move
 *    forward on `until`, and a slide with no point on `effector`.
 * 8. A foot strokes between two goals on its own side, and a pivot by a foot
 *    is refused on `effector`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the clock, the swing, the scatter, the envelope, the paths, the events, order independence and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares strokes through the generator on performers' contexts and reads their clocks, reads and events.
 * @evidence contracts/development/testing.md#independent-expectations Expected shares are the minimum-jerk polynomial and sin², the expected wrist the targets blended by hand, the bounds the truncated coefficients of variation.
 */
export async function test_motions_authoring_repeat_stroke(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const contextAt = (
    level: "novice" | "elite",
  ): IAutoMovieMotionHumanActionContext<object> => ({
    ...motionActionContext(body, {}),
    skill: humanSkillResolve({ type: "level", level }, "unit"),
  });
  const novice = contextAt("novice");
  const elite = contextAt("elite");
  const jerk = (u: number): number => u * u * u * (10 - 15 * u + 6 * u * u);

  // 1. The clock and the swing.
  const clock: IHumanStrokeClock = humanStrokeClock(novice, {
    count: COUNT,
    start: AT,
    end: UNTIL,
  });
  const readClock = prepareHumanStrokeAt(clock);
  TestValidator.predicate(
    "the cycles fill the window in order",
    clock.bounds.length === COUNT + 1 &&
      clock.bounds[0] === AT &&
      clock.bounds[COUNT] === UNTIL &&
      clock.bounds.every(
        (b: number, i: number): boolean => i === 0 || b > clock.bounds[i - 1]!,
      ),
  );
  TestValidator.predicate(
    "each cycle swings out and back by the minimum-jerk share",
    clock.amplitudes.every((amplitude: number, n: number): boolean => {
      const start: number = clock.bounds[n]!;
      const end: number = clock.bounds[n + 1]!;
      const at = (u: number): number =>
        readClock(start + (end - start) * u).swing;
      return (
        nclose(at(0), 0, 1e-12) &&
        nclose(at(0.5), amplitude, 1e-12) &&
        nclose(at(0.2), amplitude * jerk(0.4), 1e-12) &&
        nclose(at(0.85), amplitude * jerk(0.3), 1e-12)
      );
    }) &&
      readClock(0.1).swing === 0 &&
      readClock(3).swing === 0,
  );

  // 2. The scatter only shortens, less for an elite.
  const spread = (c: IHumanStrokeClock): number =>
    Math.max(...c.amplitudes.map((a: number) => 1 - a));
  const many = (context: IAutoMovieMotionHumanActionContext<object>) =>
    humanStrokeClock(context, { count: 40, start: 0, end: 20 });
  const loose: IHumanStrokeClock = many(novice);
  const tight: IHumanStrokeClock = many(elite);
  TestValidator.predicate(
    "amplitudes lie in (0, 1], the elite nearer the nominal stroke",
    [loose, tight].every((c) =>
      c.amplitudes.every((a: number) => a > 0 && a <= 1),
    ) &&
      spread(tight) <= HUMAN_VARIATION_DRAW_TRUNCATE * 0.03 + 1e-12 &&
      spread(loose) <= HUMAN_VARIATION_DRAW_TRUNCATE * 0.12 + 1e-12 &&
      spread(tight) < spread(loose),
  );

  // 3. The envelope.
  const shaped: IHumanStrokeClock = humanStrokeClock(elite, {
    count: COUNT,
    start: AT,
    end: UNTIL,
    envelope: "sine2",
  });
  const flat: IHumanStrokeClock = humanStrokeClock(elite, {
    count: COUNT,
    start: AT,
    end: UNTIL,
  });
  TestValidator.predicate(
    "the sine2 envelope scales each cycle",
    shaped.amplitudes.every((a: number, n: number): boolean =>
      nclose(
        a,
        flat.amplitudes[n]! * Math.sin((Math.PI * (n + 0.5)) / COUNT) ** 2,
        1e-12,
      ),
    ),
  );

  // 4. The between and slide paths over a reader that puts the wrist on the
  // target's origin.
  const reader =
    (context: IAutoMovieMotionHumanActionContext<object>) =>
    (goal: IAutoMovieMotionHumanEffectorGoal) => {
      const frame = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: goal.target,
      });
      return (
        _posture: IAutoMovieMotionHumanPosture,
        time: number,
      ): IAutoMovieHumanLimbGoal => {
        const point: IAutoMovieVector3 = frame(time).position;
        return { point, bend: { x: point.x, y: point.y - 0.3, z: point.z } };
      };
    };
  const world = (p: IAutoMovieVector3) =>
    ({
      type: "world",
      transform: { position: p, rotation: AutoMovieEngineQuaternion.identity() },
    }) as const;
  const between: IAutoMovieMotionHumanRepeatBetween = {
    type: "between",
    from: { effector: { type: "hand", side: "right" }, target: world(A) },
    to: { effector: { type: "hand", side: "right" }, target: world(B) },
  };
  const stroked = humanStrokeArm(elite, {
    stroke: between,
    count: COUNT,
    start: AT,
    end: UNTIL,
    events: "cut",
    reader: reader(elite),
  });
  const timing: IHumanStrokeClock = humanStrokeClock(elite, {
    count: COUNT,
    start: AT,
    end: UNTIL,
  });
  const readTiming = prepareHumanStrokeAt(timing);
  const segment = AutoMovieEngineVector3.prepareLerp(A, B);
  const posture: IAutoMovieMotionHumanPosture = elite.entry.posture;
  TestValidator.predicate(
    "a between stroke moves the wrist from A toward B by the swing",
    [0.5, 0.9, 1.37, 2.2, 2.5].every((t: number): boolean =>
      vclose(
        stroked.hold.read(posture, t).point,
        segment(readTiming(t).swing),
        1e-12,
      ),
    ) &&
      stroked.hold.start === AT &&
      stroked.hold.end === UNTIL,
  );
  const slid = humanStrokeArm(elite, {
    stroke: {
      type: "slide",
      goal: world(A),
      along: { x: 2, y: 0, z: 0 },
      travel: 0.14,
    },
    effector: { type: "hand", side: "right" },
    count: COUNT,
    start: AT,
    end: UNTIL,
    reader: reader(elite),
  });
  TestValidator.predicate(
    "a slide moves the wrist along its line by its travel times the swing",
    [0.7, 1.5, 2.3].every((t: number): boolean =>
      vclose(
        slid.hold.read(posture, t).point,
        AutoMovieEngineVector3.add(A, {
          x: 0.14 * readTiming(t).swing,
          y: 0,
          z: 0,
        }),
        1e-12,
      ),
    ),
  );

  // 5. Events.
  TestValidator.predicate(
    "events lie at each cycle's turn, at its end for a pivot",
    stroked.events.length === COUNT &&
      stroked.events.every(
        (e, n: number): boolean =>
          e.name === `cut${n + 1}` &&
          nclose(e.time, (timing.bounds[n]! + timing.bounds[n + 1]!) / 2, 1e-12),
      ) &&
      humanStrokeDecisive({ type: "pivot", goal: world(A), about: "wrist", angle: 30 }, timing)
        .every((s: number, n: number) => s === timing.bounds[n + 1]),
  );

  // 6. Order independence.
  const times: number[] = [0.6, 1.1, 1.8, 2.4];
  const forward: string[] = times.map((t: number) =>
    JSON.stringify(stroked.hold.read(posture, t)),
  );
  const again = humanStrokeArm(elite, {
    stroke: between,
    count: COUNT,
    start: AT,
    end: UNTIL,
    reader: reader(elite),
  });
  const backward: string[] = [...times]
    .reverse()
    .map((t: number) => JSON.stringify(again.hold.read(posture, t)))
    .reverse();
  TestValidator.equals("reads do not depend on order", backward, forward);

  // 8. A foot strokes between goals; it does not pivot.
  const left = { type: "foot", side: "left" } as const;
  const kicked: IAutoMovieMotionHumanRepeatBetween = {
    type: "between",
    from: { effector: left, target: world(A) },
    to: { effector: left, target: world(B) },
  };
  const footed = humanStrokeArm(elite, {
    stroke: kicked,
    count: COUNT,
    start: AT,
    end: UNTIL,
    reader: reader(elite),
  });
  TestValidator.predicate(
    "a foot strokes between two goals on its own side, and does not pivot",
    humanStrokeSide(elite, kicked, undefined) === "left" &&
      [0.9, 1.6].every((t: number): boolean =>
        vclose(
          footed.hold.read(posture, t).point,
          segment(readTiming(t).swing),
          1e-12,
        ),
      ) &&
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        humanStrokeArm(elite, {
          stroke: { type: "pivot", goal: world(A), about: "wrist", angle: 30 },
          effector: left,
          count: COUNT,
          start: AT,
          end: UNTIL,
          reader: reader(elite),
        }),
      )?.axis === "effector",
  );

  // 7. Refusals.
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  TestValidator.predicate(
    "a fractional or zero count, a still window and a pointless slide are refused",
    refused("count", () =>
      humanStrokeClock(elite, { count: 2.5, start: AT, end: UNTIL }),
    ) &&
      refused("count", () =>
        humanStrokeClock(elite, { count: 0, start: AT, end: UNTIL }),
      ) &&
      refused("until", () =>
        humanStrokeClock(elite, { count: 2, start: AT, end: AT }),
      ) &&
      refused("effector", () =>
        humanStrokeArm(elite, {
          stroke: { type: "slide", goal: world(A), along: { x: 1, y: 0, z: 0 }, travel: 0.1 },
          count: 2,
          start: AT,
          end: UNTIL,
          reader: reader(elite),
        }),
      ),
  );
}
