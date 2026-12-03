import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeQuadrupedGait,
} from "@automovie/archetypes";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * A legged plan refuses each documented defect on the field that owns it.
 *
 * Scenarios:
 *
 * 1. A timed trajectory, which has no speed profile, refuses on `trajectory`; a
 *    jerk-capped trajectory, whose acceleration is no longer piecewise constant,
 *    refuses on `trajectory.jerk`.
 * 2. A leg driven in reverse refuses on that leg's `reverse` for a table without a
 *    backward gait, and a cue commanding another gait there refuses on the
 *    cue's `gait`.
 * 3. A tempo outside -1 to 1 refuses on `body.tempo` with its range.
 * 4. A table with a mass change rule and no body mass refuses on `body.mass`.
 * 5. A cue naming a gait the table lacks refuses on its `gait`; a cue starting
 *    before the previous one ends refuses on its `from`.
 * 6. A trajectory faster than the fastest gait's rows refuses on `trajectory.speed` with
 *    the gait's range.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each refused defect and the axis it is reported on.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real plan with one defect each and reads the returned failure's axis and range.
 * @evidence contracts/development/testing.md#independent-expectations The axes and ranges are the documented contract: tempo spans -1 to 1, the horse table's gallop row tops out at 8 m/s at its reference height, and the horse's canter change is a mass rule.
 */
export function test_motions_legged_refusals(): void {
  const base: IAutoMovieMotionLegged.IProps<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string
  > = {
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: {
      withers: AutoMovieArchetypeEquineGait.REFERENCE,
      hip: 0.85,
      mass: 400,
    },
    trajectory: line(3),
  };
  const timed: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed([
      { time: 0, x: 0, z: 0 },
      { time: 4, x: 0, z: 12 },
    ]);
  if (!timed.success) throw new Error(timed.reason);
  axis("a timed trajectory", { ...base, trajectory: timed.plan }, "trajectory");
  const capped: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 60 }],
      cruise: 3,
      acceleration: 1,
      deceleration: 1,
      jerk: 2,
    });
  if (!capped.success) throw new Error(capped.reason);
  axis(
    "a jerk-capped trajectory",
    { ...base, trajectory: capped.plan },
    "trajectory.jerk",
  );

  const backward: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 10, reverse: true }],
      cruise: 1,
      acceleration: 1,
      deceleration: 1,
    });
  if (!backward.success) throw new Error(backward.reason);
  const forward: AutoMovieArchetypeQuadrupedGait.ITable = {
    ...AutoMovieArchetypeEquineGait.TABLE,
    backward: undefined,
  };
  axis(
    "a reversed leg for a table that does not back",
    { ...base, table: forward, trajectory: backward.plan },
    "trajectory.legs[0].reverse",
  );
  axis(
    "a cue commanding a trot where the trajectory backs",
    {
      ...base,
      trajectory: backward.plan,
      cues: [{ start: -1, end: 1_000, gait: "trot" }],
    },
    "cues[0].gait",
  );

  const tempo: IAutoMovieMotionLeggedFailure = axis(
    "a tempo of 2",
    { ...base, body: { ...base.body, tempo: 2 } },
    "body.tempo",
  );
  TestValidator.equals("the tempo's range", tempo.feasible, {
    type: "range",
    minimum: -1,
    maximum: 1,
    unit: "",
  });
  axis(
    "no mass for a mass change rule",
    { ...base, body: { withers: base.body.withers, hip: base.body.hip } },
    "body.mass",
  );
  axis(
    "a cue for a gait the table lacks",
    {
      ...base,
      cues: [{ start: 0, end: 1, gait: "tolt" }],
    },
    "cues[0].gait",
  );
  axis(
    "overlapping cues",
    {
      ...base,
      cues: [
        { start: 0, end: 2, gait: "walk" },
        { start: 1, end: 3, gait: "trot" },
      ],
    },
    "cues[1].from",
  );
  const fast: IAutoMovieMotionLeggedFailure = axis(
    "a trajectory faster than a gallop",
    { ...base, trajectory: line(12) },
    "trajectory.speed",
  );
  TestValidator.predicate(
    "the refusal gives the gallop's range",
    fast.feasible !== null && fast.feasible.maximum === 8,
  );
}

function axis(
  title: string,
  props: IAutoMovieMotionLegged.IProps<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string
  >,
  expected: string,
): IAutoMovieMotionLeggedFailure {
  const result:
    | IAutoMovieMotionLegged.ISuccess
    | IAutoMovieMotionLeggedFailure = AutoMovieMotionLegged.plan(props);
  if (result.success) throw new Error(`${title} was not refused`);
  TestValidator.equals(
    `${title} refuses on ${expected}`,
    result.axis,
    expected,
  );
  return result;
}

/* A long straight at a constant speed. */
function line(speed: number): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: speed * 20 }],
      cruise: speed,
      startSpeed: speed,
      endSpeed: speed,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}
