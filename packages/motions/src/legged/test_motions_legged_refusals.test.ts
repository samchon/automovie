import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeQuadrupedGait,
} from "../../../archetypes/src/index";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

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
  assert.deepEqual(
    tempo.feasible,
    {
    type: "range",
    minimum: -1,
    maximum: 1,
    unit: "",
},
    "the tempo's range",
  );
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
  assert.ok(
    fast.feasible !== null && fast.feasible.maximum === 8,
    "the refusal gives the gallop's range",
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
  assert.deepEqual(result.axis, expected, `${title} refuses on ${expected}`);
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
