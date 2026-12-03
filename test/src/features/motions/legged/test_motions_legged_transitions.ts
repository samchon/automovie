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

/**
 * Gait and lead changes keep every foot's rhythm, a departure starts square
 * with a fore, and a halt ends square.
 *
 * Scenarios:
 *
 * 1. From a stand to a gallop and back: the speed calls walk, trot, canter and
 *    gallop in turn, and back down; every foot lifts after it lands and lands
 *    again only after it lifts, and the stride clock never runs back or jumps.
 * 2. The departure starts with all four feet down, the first to lift a fore.
 * 3. At the halt every foot lands and stays down.
 * 4. A canter on a figure of eight changes lead once, on the straight between the
 *    turns, in a suspension: every foot of the new lead lands after a moment
 *    with no foot down.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the gait ladder, the square departure and halt, and the flying change checked.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real footfalls on the horse's table over planned trajectories and checks every stance, the stride clock and the lead-change cue the law returns.
 * @evidence contracts/development/testing.md#independent-expectations The gait order follows the table's change points; dressage horses move off from the halt with a forelimb (Argue and Clayton 1993); a correct flying change swaps all four limbs within one suspension.
 */
export function test_motions_legged_transitions(): void {
  const ladder: IAutoMovieMotionLegged.IPlan = plan(
    straight({ length: 400, cruise: 7.8, rate: 1 }),
  );
  const gaits: string[] = ladder.instants
    .filter((i: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      i.name.startsWith("gait:"),
    )
    .map((i: IAutoMovieMotionEntityPlan.IInstant): string => i.name);
  TestValidator.equals("the speed calls each gait up and back down", gaits, [
    "gait:walk-trot",
    "gait:trot-canter",
    "gait:canter-gallop",
    "gait:gallop-canter",
    "gait:canter-trot",
    "gait:trot-walk",
  ]);
  for (const effector of ["leftFore", "rightFore", "leftHind", "rightHind"]) {
    const own: IAutoMovieMotionLegged.IStance[] = ladder.stances.filter(
      (s: IAutoMovieMotionLegged.IStance): boolean => s.effector === effector,
    );
    TestValidator.predicate(
      `the ${effector} lifts after it lands and lands again only after it lifts`,
      own.every(
        (s: IAutoMovieMotionLegged.IStance, k: number): boolean =>
          s.end >= s.start && (k === 0 || s.start > own[k - 1]!.end),
      ),
    );
  }
  let previous: number = ladder.cycle.turns(0);
  let steady: boolean = true;
  for (let t: number = 0.001; t < 120; t += 0.001) {
    const turns: number = ladder.cycle.turns(t);
    if (turns < previous - 1e-9 || turns - previous > 0.05) steady = false;
    previous = turns;
  }
  TestValidator.predicate("the stride clock never runs back or jumps", steady);

  const first: IAutoMovieMotionLegged.IStance[] = [
    "leftFore",
    "rightFore",
    "leftHind",
    "rightHind",
  ].map(
    (effector: string): IAutoMovieMotionLegged.IStance =>
      ladder.stances.find(
        (s: IAutoMovieMotionLegged.IStance): boolean => s.effector === effector,
      )!,
  );
  TestValidator.predicate(
    "every foot is down at the start",
    first.every((s: IAutoMovieMotionLegged.IStance): boolean => s.start === 0),
  );
  const lifter: IAutoMovieMotionLegged.IStance = [...first].sort(
    (
      a: IAutoMovieMotionLegged.IStance,
      b: IAutoMovieMotionLegged.IStance,
    ): number => a.end - b.end,
  )[0]!;
  TestValidator.predicate(
    "the first foot to move off is a fore",
    lifter.effector.endsWith("Fore"),
  );
  for (const effector of ["leftFore", "rightFore", "leftHind", "rightHind"]) {
    const own: IAutoMovieMotionLegged.IStance[] = ladder.stances.filter(
      (s: IAutoMovieMotionLegged.IStance): boolean => s.effector === effector,
    );
    TestValidator.predicate(
      `the ${effector} stays down at the halt`,
      own[own.length - 1]!.end === Infinity,
    );
  }

  const eight: IAutoMovieMotionLegged.IPlan = plan(figureEight(), "canter");
  const changes: IAutoMovieMotionLegged.IStride[] = eight.strides.filter(
    (s: IAutoMovieMotionLegged.IStride, k: number): boolean =>
      k > 0 && s.lead !== eight.strides[k - 1]!.lead,
  );
  TestValidator.equals(
    "the figure of eight changes lead once",
    changes.length,
    1,
  );
  const change: IAutoMovieMotionLegged.IStride = changes[0]!;
  const middle: number = eight.strides[0]!.start + (STRAIGHT_FROM + 6) / 5;
  TestValidator.predicate(
    "the change comes on the straight's middle, within a stride",
    Math.abs(change.start - middle) <= change.end - change.start,
  );
  const landed: number = Math.min(
    ...eight.stances
      .filter(
        (s: IAutoMovieMotionLegged.IStance): boolean =>
          s.stride === change.index,
      )
      .map((s: IAutoMovieMotionLegged.IStance): number => s.start),
  );
  const down: (t: number) => boolean = (t: number): boolean =>
    eight.stances.some(
      (s: IAutoMovieMotionLegged.IStance): boolean =>
        s.start <= t && t <= s.end,
    );
  let suspended: boolean = false;
  for (let t: number = change.start; t < landed; t += 0.001)
    if (!down(t)) suspended = true;
  TestValidator.predicate(
    "the new lead's first foot lands after a suspension",
    suspended,
  );
}

/* The figure of eight's straight begins this far along the path, metres. */
const STRAIGHT_FROM: number = 2 * Math.PI * 8;

/* A straight from a stand to a cruise and back to a stand. */
function straight(props: {
  length: number;
  cruise: number;
  rate: number;
}): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: props.length }],
      cruise: props.cruise,
      acceleration: props.rate,
      deceleration: props.rate,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A left circle of 8 m, a 12 m straight and a right circle, at 5 m/s. */
function figureEight(): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "turn", radius: 8, angle: 360 },
        { kind: "straight", length: 12 },
        { kind: "turn", radius: 8, angle: -360 },
      ],
      cruise: 5,
      startSpeed: 5,
      endSpeed: 5,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

function plan(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  gait?: AutoMovieArchetypeEquineGait.Gait,
): IAutoMovieMotionLegged.IPlan {
  const planned:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan({
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: {
      withers: AutoMovieArchetypeEquineGait.REFERENCE,
      hip: 0.85,
      mass: 400,
    },
    trajectory,
    ...(gait === undefined ? {} : { cues: [{ start: -1, end: 1_000, gait }] }),
  });
  if (!planned.success) throw new Error(`${planned.axis}: ${planned.reason}`);
  return planned.value;
}
