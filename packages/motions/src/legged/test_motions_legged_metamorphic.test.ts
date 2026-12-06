import { AutoMovieArchetypeEquineGait } from "@automovie/archetypes";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * A legged plan obeys dynamic similarity, mirror symmetry, time shift and
 * determinism.
 *
 * Scenarios:
 *
 * 1. Froude: a horse four times as tall on a trajectory four times as long, at twice
 *    the speed with the same rates, lands every foot at twice the seconds, its
 *    walk-to-trot change included.
 * 2. Mirror: a canter on a trajectory that turns left takes the left lead, and on the
 *    mirrored trajectory the right lead, each foot landing when its mirror did.
 * 3. Time shift: the same trajectory begun later shifts every cue by as much.
 * 4. Determinism: two plans are equal, and the stride clock reads the same at
 *    shuffled seconds as in order.
 * 5. Individual tempo: two seeds give distinct cadences within the measured spread
 *    at the same canter speed, and an authored tempo takes precedence.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the four relations and the trajectories that exercise them.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real footfalls on the horse's table over planned trajectories of legs and compares the returned cues, stances and stride clock.
 * @evidence contracts/development/testing.md#independent-expectations Dynamic similarity scales speeds by the square root of the height ratio and times by the same factor (2 for a fourfold height); a mirrored trajectory swaps left and right limbs at equal seconds; a trajectory delayed by 2.5 s delays every cue by 2.5 s.
 */
export function test_motions_legged_metamorphic(): void {
  // 1. Froude scaling: 4x height, 4x length, 2x speed.
  const small: IAutoMovieMotionLegged.IPlan = plan(
    trajectory({ length: 40, cruise: 3, rate: 1 }),
    1,
  );
  const tall: IAutoMovieMotionLegged.IPlan = plan(
    trajectory({ length: 160, cruise: 6, rate: 1 }),
    4,
  );
  TestValidator.predicate(
    "the small horse changes from walk to trot",
    small.instants.some(
      (i: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        i.name === "gait:walk-trot",
    ),
  );
  TestValidator.equals(
    "the tall horse gives the same cues",
    tall.instants.map(
      (i: IAutoMovieMotionEntityPlan.IInstant): string => i.name,
    ),
    small.instants.map(
      (i: IAutoMovieMotionEntityPlan.IInstant): string => i.name,
    ),
  );
  TestValidator.predicate(
    "the tall horse's cues come at twice the seconds",
    tall.instants.every(
      (i: IAutoMovieMotionEntityPlan.IInstant, k: number): boolean =>
        nclose(i.time, 2 * small.instants[k]!.time, 1e-7),
    ),
  );

  // 2. Mirror.
  const left: IAutoMovieMotionLegged.IPlan = plan(curve(180), 1, "canter");
  const right: IAutoMovieMotionLegged.IPlan = plan(curve(-180), 1, "canter");
  TestValidator.predicate(
    "a left turn canters on the left lead and a right turn on the right",
    left.strides.every(
      (s: IAutoMovieMotionLegged.IStride): boolean => s.lead === "left",
    ) &&
      right.strides.every(
        (s: IAutoMovieMotionLegged.IStride): boolean => s.lead === "right",
      ),
  );
  const swapped: Record<string, string> = {
    leftFore: "rightFore",
    rightFore: "leftFore",
    leftHind: "rightHind",
    rightHind: "leftHind",
  };
  TestValidator.predicate(
    "each foot lands when its mirror did",
    left.stances.every((stance: IAutoMovieMotionLegged.IStance): boolean => {
      const mirror: IAutoMovieMotionLegged.IStance | undefined =
        right.stances.find(
          (other: IAutoMovieMotionLegged.IStance): boolean =>
            other.effector === swapped[stance.effector] &&
            other.count === stance.count,
        );
      return (
        mirror !== undefined &&
        nclose(mirror.start, stance.start, 1e-9) &&
        (mirror.end === stance.end || nclose(mirror.end, stance.end, 1e-9))
      );
    }),
  );

  // 3. Time shift.
  const later: IAutoMovieMotionLegged.IPlan = plan(
    trajectory({ length: 40, cruise: 3, rate: 1, time: 2.5 }),
    1,
  );
  TestValidator.predicate(
    "a later trajectory gives every cue 2.5 s later",
    later.instants.length === small.instants.length &&
      later.instants.every(
        (i: IAutoMovieMotionEntityPlan.IInstant, k: number): boolean =>
          i.name === small.instants[k]!.name &&
          nclose(i.time, small.instants[k]!.time + 2.5, 1e-9),
      ),
  );

  // 4. Determinism.
  const again: IAutoMovieMotionLegged.IPlan = plan(
    trajectory({ length: 40, cruise: 3, rate: 1 }),
    1,
  );
  TestValidator.equals(
    "the same props give the same plan",
    JSON.stringify([again.strides, again.stances, again.instants]),
    JSON.stringify([small.strides, small.stances, small.instants]),
  );
  const seconds: number[] = Array.from(
    { length: 200 },
    (_: unknown, k: number): number => k * 0.07,
  );
  const ordered: number[] = seconds.map((s: number): number =>
    small.cycle.turns(s),
  );
  const shuffled: number[] = [...seconds]
    .reverse()
    .map((s: number): number => again.cycle.turns(s))
    .reverse();
  TestValidator.equals(
    "the clock reads the same in any order",
    shuffled,
    ordered,
  );

  // 5. A stable seed draws one individual tempo within the canter's spread.
  const row: IAutoMovieGaitTable.IRow =
    AutoMovieArchetypeEquineGait.TABLE.gaits.canter!.rows.find(
      (sample: IAutoMovieGaitTable.IRow): boolean => sample.speed === 5,
    )!;
  const track: IAutoMovieMotionTrajectory.IPlan = curve(180);
  const at: number = track.knots[0]!;
  const first: IAutoMovieMotionLegged.IPlan = plan(track, 1, "canter", {
    seed: "rowan",
  });
  const second: IAutoMovieMotionLegged.IPlan = plan(track, 1, "canter", {
    seed: "juniper",
  });
  TestValidator.predicate(
    "the two individuals canter at different cadences at the same speed",
    !nclose(first.cycle.period(at), second.cycle.period(at), 1e-8),
  );
  TestValidator.predicate(
    "each cadence stays within the measured canter row",
    [first, second].every(
      (individual: IAutoMovieMotionLegged.IPlan): boolean =>
        Math.abs(individual.cycle.period(at) - row.stride) <=
        row.deviation + 1e-12,
    ),
  );
  const replay: IAutoMovieMotionLegged.IPlan = plan(curve(-180), 1, "canter", {
    seed: "rowan",
  });
  TestValidator.predicate(
    "the same individual keeps its cadence on another trajectory",
    nclose(replay.cycle.period(at), first.cycle.period(at), 1e-12),
  );
  const explicit: IAutoMovieMotionLegged.IPlan = plan(track, 1, "canter", {
    seed: "rowan",
    tempo: 0,
  });
  TestValidator.predicate(
    "an explicit central tempo takes precedence over the seed",
    nclose(explicit.cycle.period(at), row.stride, 1e-12),
  );
}

/* A straight from a stand to a cruise and back to a stand. */
function trajectory(props: {
  length: number;
  cruise: number;
  rate: number;
  time?: number;
}): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: props.length }],
      cruise: props.cruise,
      acceleration: props.rate,
      deceleration: props.rate,
      ...(props.time === undefined ? {} : { time: props.time }),
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A constant 5 m/s run: a straight, a half circle of 15 m and a straight. */
function curve(angle: number): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 10 },
        { kind: "turn", radius: 15, angle },
        { kind: "straight", length: 10 },
      ],
      cruise: 5,
      startSpeed: 5,
      endSpeed: 5,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* The horse at a multiple of its table's reference height. */
function plan(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  height: number,
  gait?: AutoMovieArchetypeEquineGait.Gait,
  individual?: { seed: string; tempo?: number },
): IAutoMovieMotionLegged.IPlan {
  const planned:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan({
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: {
      withers: AutoMovieArchetypeEquineGait.REFERENCE * height,
      hip: 0.85 * height,
      mass: 400,
      tempo: individual?.tempo,
    },
    trajectory,
    seed: individual?.seed,
    ...(gait === undefined ? {} : { cues: [{ start: -1, end: 1_000, gait }] }),
  });
  if (!planned.success) throw new Error(`${planned.axis}: ${planned.reason}`);
  return planned.value;
}
