import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeQuadrupedLocomotion,
  AutoMovieArchetypeRefusal,
} from "@automovie/archetypes";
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
 * A horse backs in its rein-back: a rearward diagonal two-beat without
 * suspension.
 *
 * Scenarios:
 *
 * 1. Walked 6 m forward, halted for a second and backed 2 m, a horse takes the
 *    rein-back on the backed leg, and the plan cues the change.
 * 2. In each rein-back stride each diagonal pair lands together.
 * 3. Through the rein-back at least two hooves are always down: it has no
 *    suspension.
 * 4. A table naming a backward gait that is not one of its explicit gaits is
 *    refused on `table.backward`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the backed leg's gait, its diagonal footfalls, its lack of suspension and the table admission's refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real footfalls on the horse's table over a planned trajectory with a reversed leg, and admits a table through the real admission.
 * @evidence contracts/development/testing.md#independent-expectations The FEI Dressage Judging Manual (2024) defines the rein-back as a rearward diagonal movement in a two-beat rhythm without a moment of suspension.
 */
export function test_motions_legged_rein_back(): void {
  const trajectory: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 6, pause: 1 },
        { kind: "straight", length: 2, reverse: true },
      ],
      cruise: 0.6,
      acceleration: 0.5,
      deceleration: 0.5,
      speeds: [0, 0],
    });
  if (!trajectory.success) throw new Error(trajectory.reason);
  const planned:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan({
      table: AutoMovieArchetypeEquineGait.TABLE,
      body: {
        withers: AutoMovieArchetypeEquineGait.REFERENCE,
        hip: 0.85,
        mass: 400,
      },
      trajectory: trajectory.plan,
    });
  if (!planned.success) throw new Error(`${planned.axis}: ${planned.reason}`);
  const plan: IAutoMovieMotionLegged.IPlan = planned.value;
  const backing: IAutoMovieMotionLegged.IStride[] = plan.strides.filter(
    (s: IAutoMovieMotionLegged.IStride): boolean =>
      trajectory.plan.at(s.start).reverse,
  );
  TestValidator.predicate(
    "the backed leg takes the rein-back",
    backing.length > 0 &&
      backing.every(
        (s: IAutoMovieMotionLegged.IStride): boolean => s.gait === "reinBack",
      ),
  );
  TestValidator.predicate(
    "the plan cues the change to the rein-back",
    plan.instants.some(
      (i: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        i.name === "gait:walk-reinBack",
    ),
  );
  const landing: (effector: string, stride: number) => number | undefined = (
    effector: string,
    stride: number,
  ): number | undefined =>
    plan.stances.find(
      (s: IAutoMovieMotionLegged.IStance): boolean =>
        s.effector === effector && s.stride === stride,
    )?.start;
  TestValidator.predicate(
    "each rein-back diagonal lands together",
    backing
      .filter((s: IAutoMovieMotionLegged.IStride): boolean => s.settled === 1)
      .every((s: IAutoMovieMotionLegged.IStride): boolean => {
        const a: number | undefined = landing("leftFore", s.index);
        const b: number | undefined = landing("rightHind", s.index);
        const c: number | undefined = landing("rightFore", s.index);
        const d: number | undefined = landing("leftHind", s.index);
        return (
          (a === undefined || (b !== undefined && nclose(a, b, 1e-9))) &&
          (c === undefined || (d !== undefined && nclose(c, d, 1e-9)))
        );
      }),
  );
  const from: number = backing[0]!.start;
  const to: number = Math.min(
    backing[backing.length - 1]!.end,
    trajectory.plan.end,
  );
  let grounded: boolean = true;
  for (let t: number = from; t < to; t += 0.002) {
    const down: number = plan.stances.filter(
      (s: IAutoMovieMotionLegged.IStance): boolean =>
        s.start <= t && t <= s.end,
    ).length;
    if (down < 2) grounded = false;
  }
  TestValidator.predicate("the rein-back has no suspension", grounded);

  TestValidator.predicate(
    "a backward gait that is not explicit is refused",
    ((): boolean => {
      try {
        AutoMovieArchetypeQuadrupedLocomotion.admit({
          ...AutoMovieArchetypeEquineGait.TABLE,
          backward: "walk",
        });
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieArchetypeRefusal &&
          error.axis === "table.backward"
        );
      }
    })(),
  );
}
