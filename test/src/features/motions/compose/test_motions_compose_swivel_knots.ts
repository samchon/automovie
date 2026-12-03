import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "../../../../../packages/motions/src/compose/internal/ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "../../../../../packages/motions/src/compose/internal/TrajectoryLimbSwivelKnotsRates";
import {
  prepareTrajectoryLimbSwivelKnotsBetween,
} from "../../../../../packages/motions/src/compose/internal/prepareTrajectoryLimbSwivelKnotsBetween";
import {
  prepareTrajectoryLimbSwivelKnotsRates as trajectoryLimbSwivelKnotsRates,
} from "../../../../../packages/motions/src/compose/internal/prepareTrajectoryLimbSwivelKnotsRates";
import { nclose } from "../../internal/nclose";

/**
 * `trajectoryLimbSwivelKnots` trajectories a limb's elbow swivel between the knots its
 * fits were solved at: `rates` lays the minimum-jerk path (Flash and Hogan
 * 1985) through each run of consecutive knots on one branch, at rest at the
 * run's ends, the swivel unwrapped step by step the short way and the forearm
 * twist a second coordinate only where every knot of the run gives one;
 * `between` reads a second between two knots on that path's quintic, keeps the
 * earlier seed where the branch changes, and takes the later one for a limb
 * whose goal begins inside the interval.
 *
 * Scenarios:
 *
 * 1. Knots at 0, 1 and 2 s with swivels 170, −170 and −150 on branch 0: unwrapped
 *    to 170, 190 and 210, at rest at both ends.
 * 2. A twist given at every knot is a second coordinate; one missing at a knot
 *    leaves the swivel alone.
 * 3. A branch change at the third knot ends the run: the second knot rests.
 * 4. Between two knots of a run at rest at both, the middle is the average.
 * 5. Before a branch change, keep the earlier seed. At the later knot, return its
 *    fitted branch or absence. A goal starting inside uses the later seed.
 * 6. A midpoint covered by both feasible arcs retains the earlier arc in its own
 *    winding. Excluding the midpoint from either arc drops the arc.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names short-angle unwrap, optional twist, branch breaks, rest endpoints, limb appearance and the shared feasible arc.
 * @evidence contracts/development/testing.md#behavioral-verification Calls trajectoryLimbSwivelKnots rates and between on typed knot records and synthetic branches, and examines angles, velocities, seeds and feasible arcs.
 * @evidence contracts/development/testing.md#independent-expectations Unwrapping 170, -170 and -150 on one branch yields 170, 190 and 210. The symmetric rest-to-rest interval reaches 40 at midpoint, and 180 retains the earlier arc only if both authored intervals contain it.
 */
export function test_motions_compose_swivel_knots(): void {
  // 1. Unwrapped and at rest.
  const knots: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
    knot(0, { swivel: 170, branch: 0, twist: 10 }),
    knot(1, { swivel: -170, branch: 0, twist: 20 }),
    knot(2, { swivel: -150, branch: 0, twist: 40 }),
  ];
  const rates: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
    knots,
    ["leftArm"],
  );
  TestValidator.predicate(
    "unwrapped the short way, at rest at the run's ends",
    rates
      .map(
        (r: TrajectoryLimbSwivelKnotsRates): number =>
          r.leftArm!.values[0]!,
      )
      .join() === "170,190,210" &&
      rates[0]!
        .leftArm!
        .velocities.every((v: number): boolean => v === 0) &&
      rates[2]!
        .leftArm!
        .velocities.every((v: number): boolean => v === 0) &&
      rates[1]!.leftArm!.velocities[0]! > 0,
  );

  // 2. The twist coordinate.
  const untwisted: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
    [knots[0]!, knot(1, { swivel: -170, branch: 0 }), knots[2]!],
    ["leftArm"],
  );
  TestValidator.predicate(
    "a twist only where every knot gives one",
    rates[1]!.leftArm!.values.length === 2 &&
      untwisted[1]!.leftArm!.values.length === 1,
  );

  // 3. A branch change.
  const split: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
    knots[0]!,
    knots[1]!,
    knot(2, { swivel: -150, branch: 1 }),
  ];
  const parted: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
    split,
    ["leftArm"],
  );
  TestValidator.predicate(
    "a branch change ends the run",
    parted[1]!
      .leftArm!
      .velocities.every((v: number): boolean => v === 0) &&
      parted[2]!.leftArm!.values[0] === -150,
  );

  // 4. Between two knots at rest.
  const two: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
    knot(0, { swivel: 20, branch: 0 }),
    knot(2, { swivel: 60, branch: 0 }),
  ];
  const pair: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
    two,
    ["leftArm"],
  );
  TestValidator.predicate(
    "the middle of a rest-to-rest piece is the average",
    nclose(
      prepareTrajectoryLimbSwivelKnotsBetween(two[0]!, two[1]!, pair[0]!, pair[1]!)(1)
        .leftArm!.swivel,
      40,
      ROUNDING,
    ),
  );

  // 5. A branch change, the fitted end, and a goal beginning inside.
  const across: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
    prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
      split[2]!,
      parted[1]!,
      parted[2]!)(1.5);
  const begins: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
    prepareTrajectoryLimbSwivelKnotsBetween(knot(0, undefined, []),
      knot(1, { swivel: 33, branch: 0 }),
      {},
      {})(0.5);
  const terminal: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
    prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
      split[2]!,
      parted[1]!,
      parted[2]!)(2);
  const released: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
    prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
      knot(2, undefined, []),
      parted[1]!,
      {})(2);
  TestValidator.predicate(
    "retain the earlier branch until the fitted endpoint takes over",
    across.leftArm === split[1]!.seeds.leftArm &&
      terminal.leftArm?.branch === 1 &&
      terminal.leftArm?.swivel === -150 &&
      released.leftArm === undefined &&
      begins.leftArm!.swivel === 33,
  );

  // 6. The rest-to-rest midpoint of the shortest 170 to -170 degree
  // turn is 180 degrees. Moving the two intervals up one turn makes
  // them [150, 200] and [175, 210], which both contain that midpoint.
  function mid(
    earlier: NonNullable<IAutoMovieSwivelSeed["feasible"]>,
    later: NonNullable<IAutoMovieSwivelSeed["feasible"]>,
  ): IAutoMovieSwivelSeed | undefined {
    const a: ITrajectoryLimbSwivelKnotsSwivelKnot = knot(0, {
      swivel: 170,
      branch: 0,
      feasible: earlier,
    });
    const b: ITrajectoryLimbSwivelKnotsSwivelKnot = knot(2, {
      swivel: -170,
      branch: 0,
      feasible: later,
    });
    const [p, q] = trajectoryLimbSwivelKnotsRates([a, b], ["leftArm"]);
    return prepareTrajectoryLimbSwivelKnotsBetween(a, b, p!, q!)(1).leftArm;
  }
  const shared: IAutoMovieSwivelSeed | undefined = mid(
    { from: -210, to: -160 },
    { from: -185, to: -150 },
  );
  const outsideEarlier: IAutoMovieSwivelSeed | undefined = mid(
    { from: 150, to: 175 },
    { from: -185, to: -150 },
  );
  const outsideLater: IAutoMovieSwivelSeed | undefined = mid(
    { from: 150, to: 200 },
    { from: -175, to: -150 },
  );
  TestValidator.predicate(
    "retain the earlier feasible arc only while the midpoint is in both",
    shared !== undefined &&
      nclose(shared.swivel, 180, ROUNDING) &&
      shared.feasible?.from === 150 &&
      shared.feasible.to === 200 &&
      outsideEarlier !== undefined &&
      outsideEarlier.feasible === undefined &&
      outsideLater !== undefined &&
      outsideLater.feasible === undefined,
  );
}

/** Rounding of a quintic's evaluation, degrees. */
const ROUNDING: number = 1e-9;

/** A knot of one limb's seed, or none. */
function knot(
  seconds: number,
  seed?: IAutoMovieSwivelSeed,
  held?: readonly AutoMovieHumanLimb[],
): ITrajectoryLimbSwivelKnotsSwivelKnot {
  return {
    time: seconds,
    seeds: seed === undefined ? {} : { leftArm: seed },
    ...(held === undefined ? {} : { held }),
  };
}
