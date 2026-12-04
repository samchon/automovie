import { HUMAN_KNOT_TIMING_MAX_ITERATION } from "./HUMAN_KNOT_TIMING_MAX_ITERATION";
import { HUMAN_KNOT_TIMING_MAX_REFINEMENT } from "./HUMAN_KNOT_TIMING_MAX_REFINEMENT";
import { HUMAN_KNOT_TIMING_MAX_SEG_LENGTH } from "./HUMAN_KNOT_TIMING_MAX_SEG_LENGTH";
import { HUMAN_KNOT_TIMING_MIN_NB_POINTS } from "./HUMAN_KNOT_TIMING_MIN_NB_POINTS";
import type { IHumanKnotTimingExcessExcess } from "./IHumanKnotTimingExcessExcess";
import type { IHumanKnotTimingLimit } from "./IHumanKnotTimingLimit";
import type { IHumanKnotTimingProblem } from "./IHumanKnotTimingProblem";
import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import type { IHumanPathParameterizationResult } from "../../posture/internal/IHumanPathParameterizationResult";
import type { IHumanPathParameterizationTimed } from "../../posture/internal/IHumanPathParameterizationTimed";
import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../posture/internal/IHumanQuinticSegmentState";
import { floorHumanKnotTiming } from "../../posture/internal/floorHumanKnotTiming";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";
import { humanQuinticSegmentPrepare } from "../../posture/internal/humanQuinticSegmentPrepare";
import { parametrizeHumanPath } from "../../posture/internal/parametrizeHumanPath";
import { prepareHumanKnotTimingExcess } from "./prepareHumanKnotTimingExcess";
import { prepareHumanLastAtOrBelow } from "../../posture/internal/prepareHumanLastAtOrBelow";
import { prepareHumanQuinticSegmentState } from "../../posture/internal/prepareHumanQuinticSegmentState";
import { timeHumanPath } from "../../posture/internal/timeHumanPath";

/*
 * The time-optimal timing of one rest-to-rest piece of a knot path under
 * velocity and acceleration limits.
 *
 * The geometric path is the minimum-jerk path through the knots (Flash and
 * Hogan 1985, J. Neurosci. 5(7):1688; `HumanMinimumJerkSpline`) on a path
 * parameter s: a quintic per knot interval (`HumanQuinticSegment`) whose
 * position, velocity and acceleration carry across each interior knot, at rest
 * at both ends. Each interval's length in s is its chord (Lee 1989, "Choosing
 * nodes in parametric curve interpolation", Computer-Aided Design 21(6):363)
 * divided by the interval's velocity limit, so s is in seconds at the limit and
 * the path velocity ṡ is near one wherever the velocity limit binds.
 *
 * The timing is TOPP-RA (Pham and Pham 2018, IEEE T-RO 34(3):645;
 * `parametrizeHumanPath`, ported from github.com/hungpham2511/toppra, MIT,
 * Copyright (c) 2017 Hung Pham) on gridpoints proposed by toppra's
 * `GeometricPath::proposeGridpoints` (cpp/src/toppra/geometric_path.cpp at
 * commit 8a2a9252e42089f1082d8d5d69b9852f32d0b338, ported here with its
 * defaults): the knots, then each interval bisected while it is longer than
 * `HUMAN_KNOT_TIMING_MAX_SEG_LENGTH` or its chord's error, `max |0.5 q''(mid)
 * Δs²|`, exceeds the precision, for at most `HUMAN_KNOT_TIMING_MAX_ITERATION`
 * passes, then every interval bisected until there are
 * `HUMAN_KNOT_TIMING_MIN_NB_POINTS`. The limits are boxes on each coordinate's
 * rate and acceleration (`LinearJointVelocity`, `LinearJointAcceleration`); a
 * gridpoint's acceleration limit A enters as the path's derivatives divided by
 * A against the unit box, the same linear constraint at that gridpoint, so each
 * interval and knot can carry its own. The time map is toppra's `ConstAccel`:
 * constant path acceleration over each grid interval.
 *
 * TOPP-RA meets the limits at the gridpoints only. Between two of them the
 * excess is bounded by the interpolation error of the method's own time map
 * (`humanKnotTimingExcess`), largest near a piece's rest ends, where the path
 * barely moves in s and the path velocity is high; so, in the error-bounded
 * spirit of AutoKnots, every interval whose bound passes the caller's
 * `overshoot` is bisected and the piece solved again, until none does or the
 * interval reaches the resolution floor (`floorHumanKnotTiming`).
 *
 * Read the result with `readHumanKnotTimingPosition` and
 * `readHumanKnotTimingState`.
 * Parameter problem: The knots, their limits and the grid's precision.
 * Returns: The piece's path and time map.
 * When two consecutive knots coincide (a hold is a dwell, not
 * a repeated knot), TOPP-RA finds the limits infeasible, or the grid's
 * refinement cannot meet the overshoot in `HUMAN_KNOT_TIMING_MAX_REFINEMENT`
 * passes.
 */
export function parametrizeHumanKnots(
  problem: IHumanKnotTimingProblem,
): IHumanKnotTimingTimed {
  const { positions, segments }: IHumanKnotTimingProblem = problem;
  const stations: number[] = [0];
  for (let j: number = 0; j + 1 < positions.length; ++j) {
    const chord: number = Math.hypot(
      ...positions[j + 1]!.map(
        (v: number, c: number): number => v - positions[j]![c]!,
      ),
    );
    if (chord <= 0) throw new Error("Consecutive knots of a piece must differ");
    stations.push(stations[j]! + chord / segments[j]!.velocity);
  }
  const derived: readonly IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives(stations, positions);
  const path: IHumanQuinticSegmentSegment[] = [];
  for (let j: number = 0; j + 1 < positions.length; ++j)
    path.push(
      humanQuinticSegmentPrepare(
        {
          position: positions[j]!,
          velocity: derived[j]!.velocity,
          acceleration: derived[j]!.acceleration,
        },
        {
          position: positions[j + 1]!,
          velocity: derived[j + 1]!.velocity,
          acceleration: derived[j + 1]!.acceleration,
        },
        stations[j + 1]! - stations[j]!,
      ),
    );
  const at = prepareHumanLastAtOrBelow(stations, path.length - 1);
  const states = path.map((segment) =>
    prepareHumanQuinticSegmentState(segment),
  );
  const excess = path.map(prepareHumanKnotTimingExcess);
  function curve(s: number): IHumanQuinticSegmentState {
    const j: number = at(s);
    return states[j]!(s - stations[j]!);
  }
  const gridpoints: number[] = propose(stations, curve, problem.precision);
  const solve = prepareSolve(problem, stations, curve);

  // TOPP-RA holds the limits at the gridpoints; bisect every interval whose
  // excess between them (`humanKnotTimingExcess`) passes the requirement and
  // whose halves stay above the floor, and solve again, until none does.
  const least: number = floorHumanKnotTiming(stations[stations.length - 1]!);
  for (let pass: number = 0; ; ++pass) {
    const timed: IHumanPathParameterizationTimed = solve(gridpoints);
    const split: number[] = [];
    for (let i: number = 0; i + 1 < gridpoints.length; ++i) {
      if ((gridpoints[i + 1]! - gridpoints[i]!) / 2 < least) continue;
      const j: number = at(gridpoints[i]!);
      const limit: IHumanKnotTimingLimit = segments[j]!;
      const bound: IHumanKnotTimingExcessExcess = excess[j]!(
        gridpoints[i]! - stations[j]!,
        gridpoints[i + 1]! - stations[j]!,
      )(
        timed.velocities[i]! ** 2,
        timed.velocities[i + 1]! ** 2,
        timed.accelerations[i]!,
      );
      if (
        bound.acceleration > problem.overshoot * limit.acceleration ||
        bound.speed > ((1 + problem.overshoot) ** 2 - 1) * limit.velocity ** 2
      )
        split.push(i);
    }
    if (split.length === 0)
      return {
        stations,
        segments: path,
        gridpoints,
        times: timed.times,
        velocities: timed.velocities,
        accelerations: timed.accelerations,
        end: timed.times[timed.times.length - 1]!,
      };
    if (pass === HUMAN_KNOT_TIMING_MAX_REFINEMENT)
      throw new Error(
        "TOPP-RA's grid cannot bring its between-gridpoint excess within the overshoot",
      );
    for (const i of split.reverse())
      gridpoints.splice(i + 1, 0, 0.5 * (gridpoints[i]! + gridpoints[i + 1]!));
  }
}

/*
 * The constraints at every gridpoint and the TOPP-RA solve over them: each
 * gridpoint's limits its interval's, and at a knot the tighter of its two
 * intervals' and its own.
 */
function prepareSolve(
  problem: IHumanKnotTimingProblem,
  stations: readonly number[],
  curve: (s: number) => IHumanQuinticSegmentState,
): (gridpoints: readonly number[]) => IHumanPathParameterizationTimed {
  const { positions, segments }: IHumanKnotTimingProblem = problem;
  const knots: IHumanKnotTimingLimit[] = stations.map(
    (_: number, station: number): IHumanKnotTimingLimit => {
      const limit: IHumanKnotTimingLimit = tighter(
        segments[Math.max(0, station - 1)]!,
        segments[Math.min(segments.length - 1, station)]!,
      );
      const own: IHumanKnotTimingLimit | null | undefined =
        problem.knots?.[station];
      return own !== undefined && own !== null ? tighter(limit, own) : limit;
    },
  );
  const unit: number[] = positions[0]!.map((): number => 1);
  const accelerations = [
    { lower: unit.map((v: number): number => -v), upper: unit },
  ];
  return (gridpoints: readonly number[]): IHumanPathParameterizationTimed => {
    const first: number[][] = [];
    const second: number[][] = [];
    const scaledFirst: number[][] = [];
    const scaledSecond: number[][] = [];
    const lower: number[][] = [];
    const upper: number[][] = [];
    let station: number = 0;
    for (const s of gridpoints) {
      const limit: IHumanKnotTimingLimit =
        station < stations.length && s === stations[station]
          ? knots[station++]!
          : segments[station - 1]!;
      const at: IHumanQuinticSegmentState = curve(s);
      first.push(at.velocity);
      second.push(at.acceleration);
      scaledFirst.push(
        at.velocity.map((v: number): number => v / limit.acceleration),
      );
      scaledSecond.push(
        at.acceleration.map((v: number): number => v / limit.acceleration),
      );
      lower.push(at.velocity.map((): number => -limit.velocity));
      upper.push(at.velocity.map((): number => limit.velocity));
    }
    const solved: IHumanPathParameterizationResult = parametrizeHumanPath({
      path: { gridpoints, first: scaledFirst, second: scaledSecond },
      velocities: [{ first, lower, upper }],
      accelerations,
      start: 0,
      end: 0,
    });
    if (solved.status !== "ok")
      throw new Error(`TOPP-RA failed in its ${solved.status} pass`);
    return timeHumanPath(gridpoints, solved.parametrization);
  };
}

/*
 * The tighter of two limits, coordinate by coordinate.
 */
function tighter(
  a: IHumanKnotTimingLimit,
  b: IHumanKnotTimingLimit,
): IHumanKnotTimingLimit {
  return {
    velocity: Math.min(a.velocity, b.velocity),
    acceleration: Math.min(a.acceleration, b.acceleration),
  };
}

/*
 * Toppra's `GeometricPath::proposeGridpoints` from the given initial
 * gridpoints: bisect an interval longer than `HUMAN_KNOT_TIMING_MAX_SEG_LENGTH`,
 * else one whose chord error `max |0.5 q''(mid) Δs²|` exceeds the threshold,
 * each bisection's right half examined next in the same pass, for at most
 * `HUMAN_KNOT_TIMING_MAX_ITERATION` passes; then bisect every interval, pass by
 * pass, until there are `HUMAN_KNOT_TIMING_MIN_NB_POINTS`.
 */
function propose(
  initial: readonly number[],
  curve: (s: number) => IHumanQuinticSegmentState,
  threshold: number,
): number[] {
  const grid: number[] = [...initial];
  for (let pass: number = 0; pass < HUMAN_KNOT_TIMING_MAX_ITERATION; ++pass) {
    let added: boolean = false;
    for (let i: number = 0; i + 1 < grid.length; ++i) {
      const mid: number = 0.5 * (grid[i]! + grid[i + 1]!);
      const dist: number = grid[i + 1]! - grid[i]!;
      if (dist > HUMAN_KNOT_TIMING_MAX_SEG_LENGTH) {
        grid.splice(i + 1, 0, mid);
        added = true;
        continue;
      }
      let error: number = 0;
      for (const v of curve(mid).acceleration)
        error = Math.max(error, Math.abs(0.5 * v * dist * dist));
      if (error > threshold) {
        grid.splice(i + 1, 0, mid);
        added = true;
      }
    }
    if (!added) break;
  }
  while (grid.length < HUMAN_KNOT_TIMING_MIN_NB_POINTS) {
    const next: number[] = [grid[0]!];
    for (let i: number = 0; i + 1 < grid.length; ++i)
      next.push(0.5 * (grid[i]! + grid[i + 1]!), grid[i + 1]!);
    grid.splice(0, grid.length, ...next);
  }
  return grid;
}
