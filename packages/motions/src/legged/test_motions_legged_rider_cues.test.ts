import { AutoMovieArchetypeEquineGait } from "@automovie/archetypes";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * A ridden horse gives a rider the cues to time to: its stride frequencies in
 * the measured bands, its diagonals in trot, its lead on a circle, and the
 * commanded changes of a formation.
 *
 * Scenarios:
 *
 * 1. A 1.6 m horse strides at 0.8 to 1.1 Hz walking at 1.8 m/s, at 1.36 to 2.0 Hz
 *    trotting at 3.6 m/s, near 1.9 Hz cantering at 7 m/s, and faster galloping
 *    than cantering at the same speed.
 * 2. In trot each `leftDiagonalOn` cue is the left fore's and the right hind's
 *    landing, and each `rightDiagonalOn` the right fore's and left hind's.
 * 3. A canter on a right-hand circle takes the right lead.
 * 4. Six horses from 1.45 to 1.70 m given the same cue change from walk to trot at
 *    the cue's second, and each marks the change there.
 * 5. A 1.6 m horse rides every Cavalry Training rate in its named gait (walk 1.8,
 *    trot 3.6, canter 5.4, gallop 6.7 and the charge at 8 m/s), its gallop
 *    striding faster than its canter.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the frequency bands, the diagonal and lead cues and the commanded formation change checked.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real footfalls on the horse's table over planned trajectories and reads the strides, stances and cues the law returns.
 * @evidence contracts/development/testing.md#independent-expectations The bands are the measured equine stride frequencies (walk 0.8-1.1 Hz, trot 1.36-2.0 Hz, canter about 1.9 Hz at 7 m/s); a trot's diagonal is named for its fore; a horse canters on the inside lead of a circle; the cavalry rates are the drill book's walk, trot, canter, gallop and charge speeds.
 */
export function test_motions_legged_rider_cues(): void {
  const body: IAutoMovieMotionLegged.IBody = {
    withers: 1.6,
    hip: 0.98,
    mass: 550,
  };
  const frequency: (
    speed: number,
    gait: AutoMovieArchetypeEquineGait.Gait,
  ) => number = (
    speed: number,
    gait: AutoMovieArchetypeEquineGait.Gait,
  ): number => {
    const steady: IAutoMovieMotionLegged.IPlan = plan(line(speed), body, gait);
    const stride: IAutoMovieMotionLegged.IStride = steady.strides[4]!;
    return 1 / (stride.end - stride.start);
  };
  const walk: number = frequency(1.8, "walk");
  const trot: number = frequency(3.6, "trot");
  const canter: number = frequency(7, "canter");
  TestValidator.predicate(
    `a 1.8 m/s walk strides at ${walk} Hz`,
    walk >= 0.8 && walk <= 1.1,
  );
  TestValidator.predicate(
    `a 3.6 m/s trot strides at ${trot} Hz`,
    trot >= 1.36 && trot <= 2.0,
  );
  TestValidator.predicate(
    `a 7 m/s canter strides at ${canter} Hz, near 1.9`,
    Math.abs(canter - 1.9) <= 0.2,
  );
  TestValidator.predicate(
    "a gallop strides faster than a canter at the same speed",
    frequency(7, "gallop") > canter,
  );

  const cavalry: [AutoMovieArchetypeEquineGait.Gait, number][] = [
    ["walk", 1.8],
    ["trot", 3.6],
    ["canter", 5.4],
    ["gallop", 6.7],
    ["gallop", 8],
  ];
  const rates: number[] = cavalry.map(
    ([gait, speed]: [AutoMovieArchetypeEquineGait.Gait, number]): number =>
      frequency(speed, gait),
  );
  TestValidator.predicate(
    "the cavalry gallop strides faster than its canter",
    rates[3]! > rates[2]!,
  );
  const trotting: IAutoMovieMotionLegged.IPlan = plan(line(3.6), body, "trot");
  const landings: (effector: string) => number[] = (
    effector: string,
  ): number[] =>
    trotting.stances
      .filter(
        (s: IAutoMovieMotionLegged.IStance): boolean =>
          s.effector === effector && s.start > 0,
      )
      .map((s: IAutoMovieMotionLegged.IStance): number => s.start);
  const cues: (prefix: string) => number[] = (prefix: string): number[] =>
    trotting.instants
      .filter((i: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        i.name.startsWith(prefix),
      )
      .map((i: IAutoMovieMotionEntityPlan.IInstant): number => i.time);
  const matches: (a: number[], b: number[]) => boolean = (
    a: number[],
    b: number[],
  ): boolean =>
    a.length > 0 &&
    a.every((t: number): boolean =>
      b.some((u: number): boolean => nclose(t, u, 1e-9)),
    );
  TestValidator.predicate(
    "each left diagonal cue is the left fore's and right hind's landing",
    matches(cues("leftDiagonalOn"), landings("leftFore")) &&
      matches(cues("leftDiagonalOn"), landings("rightHind")),
  );
  TestValidator.predicate(
    "each right diagonal cue is the right fore's and left hind's landing",
    matches(cues("rightDiagonalOn"), landings("rightFore")) &&
      matches(cues("rightDiagonalOn"), landings("leftHind")),
  );

  const circle: IAutoMovieMotionLegged.IPlan = plan(
    trajectory({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "turn", radius: 10, angle: -360 }],
      cruise: 5,
      startSpeed: 5,
      endSpeed: 5,
    }),
    body,
    "canter",
  );
  TestValidator.predicate(
    "a right-hand circle canters on the right lead",
    circle.strides.every(
      (s: IAutoMovieMotionLegged.IStride): boolean => s.lead === "right",
    ),
  );

  for (const withers of [1.45, 1.5, 1.55, 1.6, 1.65, 1.7]) {
    const ridden: IAutoMovieMotionLegged.IPlan = plan(
      trajectory({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 60 }],
        cruise: 3.6,
        acceleration: 0.5,
        deceleration: 0.5,
      }),
      { withers, hip: withers * 0.61, mass: 550 },
      undefined,
      [
        { start: -1, end: 5, gait: "walk" },
        { start: 5, end: 1_000, gait: "trot" },
      ],
    );
    const change: IAutoMovieMotionLegged.IStride = ridden.strides.find(
      (s: IAutoMovieMotionLegged.IStride): boolean => s.gait === "trot",
    )!;
    const before: IAutoMovieMotionLegged.IStride =
      ridden.strides[change.index - 1]!;
    TestValidator.equals(
      `a ${withers} m horse trots on at the cue's second`,
      [before.end, change.start],
      [5, 5],
    );
    TestValidator.predicate(
      `a ${withers} m horse marks its change at the cue's second`,
      ridden.instants.some(
        (i: IAutoMovieMotionEntityPlan.IInstant): boolean =>
          i.name === "gait:walk-trot" && i.time === 5,
      ),
    );
  }
}

function trajectory(
  props: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(props);
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A long straight at a constant speed. */
function line(speed: number): IAutoMovieMotionTrajectory.IPlan {
  return trajectory({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: speed * 20 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
}

function plan(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  body: IAutoMovieMotionLegged.IBody,
  gait?: AutoMovieArchetypeEquineGait.Gait,
  cues?: IAutoMovieMotionLegged.ICue<AutoMovieArchetypeEquineGait.Gait>[],
): IAutoMovieMotionLegged.IPlan {
  const planned:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan({
    table: AutoMovieArchetypeEquineGait.TABLE,
    body,
    trajectory,
    cues: cues ?? (gait === undefined ? [] : [{ start: -1, end: 1_000, gait }]),
  });
  if (!planned.success) throw new Error(`${planned.axis}: ${planned.reason}`);
  return planned.value;
}
