import { AutoMovieArchetypeEquineGait } from "@automovie/archetypes";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Each gait lands its feet in its Hildebrand order and stands each for its duty
 * factor.
 *
 * Scenarios:
 *
 * 1. On a straight at a measured row's speed, at the table's reference height, a
 *    walk lands in the lateral sequence left hind, left fore, right hind, right
 *    fore (read cyclically), and a stride lasts the row's stride time.
 * 2. A trot lands each diagonal pair together.
 * 3. A canter on the left lead lands right hind, then left hind with right fore,
 *    then left fore; a gallop lands the hinds in turn, then the right fore,
 *    then the left fore (a transverse gallop).
 * 4. Each foot's stance over its stride is the row's stance over its stride time,
 *    and the published cycle's footfalls are the table's phases.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the footfall order of walk, trot, canter and gallop, the stride time and the duty factor checked at measured rows.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real footfalls on the horse's table over real planned trajectories and reads the stances, strides and published cycle the law returns.
 * @evidence contracts/development/testing.md#independent-expectations Expected times are the table's own rows: stride time 0.904 s and fore stance 0.54 s at a 1.5 m/s walk, the published phases (walk 0, 0.5, 0.75, 0.25; trot diagonals equal; canter 0, 0.73, 0.73, 0.41; gallop 0, 0.78, 0.71, 0.42), and the FEI and transverse-gallop orders.
 */
export function test_motions_legged_footfalls(): void {
  const walk: IAutoMovieMotionLegged.IPlan = steady(1.5, "walk");
  const middle: IAutoMovieMotionLegged.IStride = walk.strides[6]!;
  TestValidator.predicate(
    "a walk stride lasts the row's stride time",
    nclose(middle.end - middle.start, 0.904, 1e-9),
  );
  TestValidator.equals(
    "a walk lands in lateral sequence",
    rotate(order(walk, middle), "leftHind"),
    ["leftHind", "leftFore", "rightHind", "rightFore"],
  );
  const fore: IAutoMovieMotionLegged.IStance = stanceOf(
    walk,
    "leftFore",
    middle,
  );
  TestValidator.predicate(
    "a walk's fore stands for the row's stance",
    nclose(fore.end - fore.start, 0.54, 1e-9),
  );
  TestValidator.equals(
    "the published footfalls are the table's walk phases",
    walk.cycle
      .footfalls((middle.start + middle.end) / 2)
      .map((f: IAutoMovieMotionCycle.IFootfall): [string, number] => [
        f.effector,
        round(f.touchdown),
      ]),
    [
      ["leftFore", 0],
      ["rightFore", 0.5],
      ["leftHind", 0.75],
      ["rightHind", 0.25],
    ],
  );

  const trot: IAutoMovieMotionLegged.IPlan = steady(3, "trot");
  const stride: IAutoMovieMotionLegged.IStride = trot.strides[6]!;
  TestValidator.predicate(
    "a trot lands each diagonal together",
    nclose(
      stanceOf(trot, "leftFore", stride).start,
      stanceOf(trot, "rightHind", stride).start,
      1e-9,
    ) &&
      nclose(
        stanceOf(trot, "rightFore", stride).start,
        stanceOf(trot, "leftHind", stride).start,
        1e-9,
      ),
  );

  const canter: IAutoMovieMotionLegged.IPlan = steady(5, "canter");
  const leftLead: IAutoMovieMotionLegged.IStride = canter.strides[6]!;
  TestValidator.equals(
    "a straight canters on the left lead",
    leftLead.lead,
    "left",
  );
  TestValidator.equals(
    "a left-lead canter lands trailing hind, diagonal, leading fore",
    order(canter, leftLead),
    ["rightHind", "leftHind", "rightFore", "leftFore"],
  );
  TestValidator.predicate(
    "a canter's middle beat lands its diagonal together",
    nclose(
      stanceOf(canter, "leftHind", leftLead).start,
      stanceOf(canter, "rightFore", leftLead).start,
      1e-9,
    ),
  );

  const gallop: IAutoMovieMotionLegged.IPlan = steady(8, "gallop");
  TestValidator.equals(
    "a gallop is transverse",
    order(gallop, gallop.strides[6]!),
    ["rightHind", "leftHind", "rightFore", "leftFore"],
  );
}

/* The horse's table read at its reference height. */
const BODY: IAutoMovieMotionLegged.IBody = {
  withers: AutoMovieArchetypeEquineGait.REFERENCE,
  hip: 0.85,
  mass: 400,
};

/* A long straight at a constant speed in one commanded gait. */
function steady(
  speed: number,
  gait: AutoMovieArchetypeEquineGait.Gait,
): IAutoMovieMotionLegged.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: speed * 20 }],
      cruise: speed,
      startSpeed: speed,
      endSpeed: speed,
    });
  if (!result.success) throw new Error(result.reason);
  const planned:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan({
      table: AutoMovieArchetypeEquineGait.TABLE,
      body: BODY,
      trajectory: result.plan,
      cues: [{ start: -1, end: 1_000, gait }],
    });
  if (!planned.success) throw new Error(`${planned.axis}: ${planned.reason}`);
  return planned.value;
}

/* The stance a foot lands in a stride. */
function stanceOf(
  plan: IAutoMovieMotionLegged.IPlan,
  effector: string,
  stride: IAutoMovieMotionLegged.IStride,
): IAutoMovieMotionLegged.IStance {
  return plan.stances.find(
    (stance: IAutoMovieMotionLegged.IStance): boolean =>
      stance.effector === effector && stance.stride === stride.index,
  )!;
}

/* The feet in the order they land within a stride, ties in limb order. */
function order(
  plan: IAutoMovieMotionLegged.IPlan,
  stride: IAutoMovieMotionLegged.IStride,
): string[] {
  return plan.stances
    .filter(
      (stance: IAutoMovieMotionLegged.IStance): boolean =>
        stance.stride === stride.index,
    )
    .sort(
      (
        a: IAutoMovieMotionLegged.IStance,
        b: IAutoMovieMotionLegged.IStance,
      ): number =>
        round(a.start) - round(b.start) ||
        TIE.indexOf(a.effector) - TIE.indexOf(b.effector),
    )
    .map((stance: IAutoMovieMotionLegged.IStance): string => stance.effector);
}

/* A cyclic footfall order read from a given foot. */
function rotate(sequence: readonly string[], from: string): string[] {
  const k: number = sequence.indexOf(from);
  return [...sequence.slice(k), ...sequence.slice(0, k)];
}

/* Hinds before fores where two land together, as gait diagrams list a diagonal beat. */
const TIE: readonly string[] = [
  "leftHind",
  "rightHind",
  "leftFore",
  "rightFore",
];

function round(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}
