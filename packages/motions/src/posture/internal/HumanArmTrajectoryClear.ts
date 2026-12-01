import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryJacobiansJacobian } from "./IHumanArmTrajectoryJacobiansJacobian";
import { prepareHumanArmWaypointJacobian } from "./HumanArmTrajectoryJacobians";
import { prepareHumanArmCarriedJacobian } from "./HumanArmTrajectoryJacobians";
import type { IHumanArmClearRow } from "./IHumanArmClearRow";

/*
 * The detour that lays a transport of an arms' trajectory clear of the body
 * (`HumanArmTrajectoryLaid`): where the trajectory's reading finds an arm's probe
 * inside a shape past what the admission allows, or a corner of the body inside
 * an arm's collider, the least change of that arm's coordinates that brings
 * every pair of that waypoint to its bound, by the pairs' own linearisation
 * (the convex subproblem's rows, `HumanArmTrajectoryConvex`: a pair's distance
 * along its normal on the point Jacobian), and the change laid over the
 * transport as a smooth bump of its path's share, whole at the waypoint's share
 * and nothing at either end, so the transport's ends and its hold stay as they
 * were. A via configuration on a blended path is how a planner lays a path
 * round an obstacle without optimising it (the approach and retreat of a
 * reach); its place and its size here are the reading's own.
 */
export namespace HumanArmTrajectoryClear {
  /*
   * A change of a transport's path laid as a bump.
   */
  export interface IDetour {
    /*
     * The ratio of the transport's path the change is whole at, in (0, 1).
     */
    ratio: number;

    /*
     * Each arm's change of coordinates there, the model's units; zeros for an
     * arm left as it is.
     */
    delta: number[][];

    /*
     * How far past what the admission allows the pair or the sweep the detour
     * answers lay before it, millimetres.
     */
    depth: number;
  }

  /*
   * The largest change of any coordinate a transport's first detour makes,
   * coordinate units: the arm optimiser's first trust region
   * (`HumanArmOptimiser`'s schedule), inside which the pairs' linearisation is
   * trusted.
   */
  export const REGION: number = 8;

  /*
   * The widest region a detour may grow to, coordinate units: the arm
   * optimiser's widest (`HumanArmOptimiser`'s schedule).
   */
  export const WIDEST: number = 32;

  /*
   * The factor a transport's region grows by after a detour that made it
   * shallower: TrajOpt's trust_expand_ratio, the arm optimiser's own.
   */
  export const EXPAND: number = 1.5;

  /*
   * The detour of a transport's deepest waypoint, none where every pair of
   * every waypoint inside the transport is within what the admission allows.
   * Parameter c: The trajectory's context.
   * Parameter from: The transport's first waypoint.
   * Parameter to: Its last waypoint.
   * Returns: The reader of each arm's detour, at its own deepest waypoint, none
   * for an arm whose every pair and sweep inside the transport lies within what
   * the admission allows, at the trajectory's coordinates, each arm at each
   * waypoint, their reading (`HumanArmTrajectoryModel.evaluate`), the ratio of
   * its path each waypoint of the transport stands at, by waypoint, and the
   * largest change of any coordinate the detour may make, coordinate units.
   */
  export function prepareDetour(
    c: HumanArmTrajectoryModel.IContext,
    from: number,
    to: number,
  ): (
    x: readonly (readonly number[])[][],
    at: HumanArmTrajectoryModel.IEvaluation,
    shares: readonly number[],
    region: number,
  ) => IDetour[] {
    // Each arm is laid round its own deepest waypoint: two arms of one
    // transport (a choke's two hands) each meet their own shapes, and a
    // detour of one arm alone leaves the other's depth as it was.
    const arms: readonly ReturnType<typeof prepareOfArm>[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        arm: number,
      ): ReturnType<typeof prepareOfArm> => prepareOfArm(c, arm, from, to),
    );
    return (
      x: readonly (readonly number[])[][],
      at: HumanArmTrajectoryModel.IEvaluation,
      shares: readonly number[],
      region: number,
    ): IDetour[] =>
      arms.flatMap((detour: ReturnType<typeof prepareOfArm>): IDetour[] => {
        const found: IDetour | undefined = detour(x, at, shares, region);
        return found === undefined ? [] : [found];
      });
  }

  /*
   * A detour's weight at a ratio of the path: 1 at its own ratio, 0 at both
   * ends, a cubic ease (`3u^2 - 2u^3`) on each side, so the path leaves and
   * meets its ends and the detour's peak with no step in its slope.
   * Parameter peak: The detour's ratio.
   * Returns: The reader of the weight in [0, 1] at the path's ratio.
   */
  export function prepareBump(peak: number): (ratio: number) => number {
    return (ratio: number): number => {
      if (ratio <= 0 || ratio >= 1) return 0;
      const u: number = ratio <= peak ? ratio / peak : (1 - ratio) / (1 - peak);
      return u * u * (3 - 2 * u);
    };
  }

  /*
   * One arm's detour of a transport (`prepareDetour`): its deepest waypoint's
   * change, none where it lies within what the admission allows.
   */
  function prepareOfArm(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    from: number,
    to: number,
  ): (
    x: readonly (readonly number[])[][],
    at: HumanArmTrajectoryModel.IEvaluation,
    shares: readonly number[],
    region: number,
  ) => IDetour | undefined {
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    // The Jacobians of the transport's waypoints, by their place in it.
    const jacobianAt: ReturnType<typeof prepareHumanArmWaypointJacobian> =
      prepareHumanArmWaypointJacobian(c, a);
    const waypoints: readonly IWaypoint[] = c.frames[a]!.slice(from, to).map(
      (
        frame: IAutoMovieMotionHumanArmGeometry.IFrame,
        i: number,
      ): IWaypoint => ({
        normals: HumanArmShapes.prepareNormals(
          frame,
          HumanArmTrajectoryModel.pairShapes(c, a, from + i),
        ),
        jacobian: jacobianAt(from + i),
      }),
    );
    return (
      x: readonly (readonly number[])[][],
      at: HumanArmTrajectoryModel.IEvaluation,
      shares: readonly number[],
      region: number,
    ): IDetour | undefined => {
      // The arm's deepest pair inside the transport past what the admission
      // allows: a waypoint's pair past the skin's slack (`HUMAN_ARM_TRAJECTORY_SKIN`), or an
      // interval's sweep past its bound (a sweep has no slack), read at the
      // interval's inner end. `excess` is how far past the admission it lies.
      let waypoint: number = -1;
      let excess: number = HUMAN_ARM_TRAJECTORY_TOLERANCE;
      let deepest: number = 0;
      let swept: ISweptRow | undefined;
      for (let k: number = from; k < to; ++k) {
        const pairs:
          | HumanArmTrajectoryModel.IEvaluation["pairs"][number][number]
          | undefined = at.pairs[a]?.[k];
        if (k > from && pairs !== undefined)
          for (const pair of [...pairs.deepest, ...pairs.embedded])
            if (
              !pair.rested &&
              pair.short - HUMAN_ARM_TRAJECTORY_SKIN > excess
            ) {
              excess = pair.short - HUMAN_ARM_TRAJECTORY_SKIN;
              deepest = pair.short;
              waypoint = k;
              swept = undefined;
            }
        // A sweep of the interval from waypoint `k` spans its own frame step
        // (`from` to `other`), read in the shape's frame at `k`; its row is
        // made at the step's later end where that lies inside the transport.
        for (const sweep of at.swept[a]?.[k] ?? []) {
          const short: number = 1000 * (sweep.lower - sweep.clear);
          if (short <= excess) continue;
          const later: boolean = sweep.other < to;
          excess = short;
          deepest = short;
          waypoint = later ? sweep.other : sweep.from;
          swept = { sweep, later, read: k };
        }
      }
      if (waypoint < 0 || !inner(waypoint)) return undefined;

      // Each pair near its bound there, a row: the change of its distance by
      // a change of the arm's coordinates, millimetres per unit, and what the
      // distance must gain to reach its bound less the tolerance. Only this
      // waypoint's Jacobian is read, so only it is made.
      const { normals, jacobian }: IWaypoint = waypoints[waypoint - from]!;
      const jac: IHumanArmTrajectoryJacobiansJacobian = jacobian(x, at);
      const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
        at.placed[a]![waypoint]!;
      const pairs: NonNullable<
        HumanArmTrajectoryModel.IEvaluation["pairs"][number][number]
      > = at.pairs[a]![waypoint]!;
      const rows: IHumanArmClearRow[] = [];

      // A sweep's row at its inner end: the shape's normal at that end of the
      // swept probe, read in the shape's frame at the interval's first
      // waypoint, where the sweep's ends are carried, and turned back into
      // that end's own frame, on the end's own Jacobian.
      if (swept !== undefined) {
        const { sweep, later, read } = swept;
        const g: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(later ? sweep.turn : sweep.first),
          waypoints[read - from]!.normals[sweep.shape]!(
            later ? sweep.to : sweep.start,
          ),
        );
        rows.push({
          coef: jac
            .probe(sweep.probe)
            .map((v: IAutoMovieVector3): number =>
              AutoMovieEngineVector3.dot(v, g),
            ),
          gain: deepest + HUMAN_ARM_TRAJECTORY_TOLERANCE,
        });
      }
      // A declared rest is drawn to its contact, not cleared of it.
      for (const pair of pairs.deepest) {
        if (pair.rested || pair.short < -HUMAN_ARM_TRAJECTORY_TOLERANCE)
          continue;
        const g: IAutoMovieVector3 = normals[pair.shape]!(
          placed.probes[pair.probe]![0],
        );
        rows.push({
          coef: jac
            .probe(pair.probe)
            .map((v: IAutoMovieVector3): number =>
              AutoMovieEngineVector3.dot(v, g),
            ),
          gain: pair.short + HUMAN_ARM_TRAJECTORY_TOLERANCE,
        });
      }
      const carried: ReturnType<typeof prepareHumanArmCarriedJacobian> =
        prepareHumanArmCarriedJacobian(placed, jac);
      for (const pair of pairs.embedded) {
        if (pair.rested || pair.short < -HUMAN_ARM_TRAJECTORY_TOLERANCE)
          continue;
        const p: IAutoMovieVector3 = pair.point;
        const g: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalShapeNormal(
          pair.shape.pose,
          pair.shape.shape,
          p,
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(p, pair.shape.centre),
          ),
        );
        rows.push({
          coef: carried(pair.owner, p).map(
            (v: IAutoMovieVector3): number => -AutoMovieEngineVector3.dot(v, g),
          ),
          gain: pair.short + HUMAN_ARM_TRAJECTORY_TOLERANCE,
        });
      }
      const step: number[] | undefined = least(rows, region);
      if (step === undefined) return undefined;
      const delta: number[][] = x.map(
        (own: readonly (readonly number[])[]): number[] =>
          new Array<number>(own[0]!.length).fill(0),
      );
      c.free[a]!.forEach((d: number, f: number): void => {
        delta[a]![d] = step[f]!;
      });
      return { ratio: shares[waypoint]!, delta, depth: excess };
    };
  }
}

/*
 * What a detour reads of a waypoint of its transport.
 */
interface IWaypoint {
  /*
   * The outward normals of the shapes the arm can read there.
   */
  normals: ReturnType<typeof HumanArmShapes.prepareNormals>;

  /*
   * Its Jacobians.
   */
  jacobian: ReturnType<ReturnType<typeof prepareHumanArmWaypointJacobian>>;
}

/*
 * The record of `ILeastRow`'s site.
 */
type ILeastRow = { coef: number[] };

/*
 * The record of `ILeastYRow`'s site.
 */
type ILeastYRow = { gain: number };

/*
 * The record of `ILeastGramQ`'s site.
 */
type ILeastGramQ = { coef: number[] };

/*
 * The record of `ILeastGramP`'s site.
 */
type ILeastGramP = { coef: number[] };

/*
 * The change meeting the rows that need a gain, by damped least squares
 * (Wampler 1986, IEEE Trans SMC 16:93; Nakamura and Hanafusa 1986, J Dyn Syst
 * Meas Control 108:163): `A' (A A' + lambda^2 I)^-1 gain`, the damping a share
 * of the strongest row's own (`DAMPING`), so a row nearly insensitive to every
 * coordinate cannot ask an unbounded change; and the change held inside a
 * region, where the rows' linearisation is trusted, the next round meeting what
 * is left.
 */
function least(
  rows: readonly IHumanArmClearRow[],
  region: number,
): number[] | undefined {
  const chosen: IHumanArmClearRow[] = rows.filter(
    (row: IHumanArmClearRow): boolean => row.gain > 0,
  );
  if (chosen.length === 0) return undefined;
  const size: number = chosen[0]!.coef.length;
  const gram: number[][] = chosen.map((p: ILeastGramP): number[] =>
    chosen.map((q: ILeastGramQ): number =>
      p.coef.reduce(
        (s: number, v: number, d: number): number => s + v * q.coef[d]!,
        0,
      ),
    ),
  );
  const strongest: number = Math.max(
    ...gram.map((row: number[], i: number): number => row[i]!),
  );
  if (strongest <= 0) return undefined;
  gram.forEach((row: number[], i: number): void => {
    row[i]! += DAMPING * strongest;
  });
  const y: number[] | undefined = solve(
    gram,
    chosen.map((row: ILeastYRow): number => row.gain),
  );
  if (y === undefined) return undefined;
  const step: number[] = new Array<number>(size).fill(0);
  chosen.forEach((row: ILeastRow, r: number): void => {
    row.coef.forEach((v: number, d: number): void => {
      step[d]! += v * y[r]!;
    });
  });
  const largest: number = Math.max(...step.map(Math.abs));
  if (largest === 0) return undefined;
  return largest > region
    ? step.map((v: number): number => (v * region) / largest)
    : step;
}

/*
 * The damping of the detour's least squares, a share of the strongest row's
 * squared norm (provisional: a row a tenth as sensitive as the strongest is met
 * about halfway).
 */
const DAMPING: number = 0.01;

/*
 * A small dense system by Gaussian elimination with partial pivoting; none when
 * singular.
 */
function solve(a: number[][], b: number[]): number[] | undefined {
  const n: number = b.length;
  const m: number[][] = a.map((row: number[], i: number): number[] => [
    ...row,
    b[i]!,
  ]);
  for (let col: number = 0; col < n; ++col) {
    let pivot: number = col;
    for (let r: number = col + 1; r < n; ++r)
      if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    if (Math.abs(m[pivot]![col]!) <= 0) return undefined;
    [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    for (let r: number = col + 1; r < n; ++r) {
      const f: number = m[r]![col]! / m[col]![col]!;
      for (let k: number = col; k <= n; ++k) m[r]![k]! -= f * m[col]![k]!;
    }
  }
  const out: number[] = new Array<number>(n).fill(0);
  for (let r: number = n - 1; r >= 0; --r) {
    let s: number = m[r]![n]!;
    for (let k: number = r + 1; k < n; ++k) s -= m[r]![k]! * out[k]!;
    out[r] = s / m[r]![r]!;
  }
  return out;
}

/*
 * The deepest sweep of a transport and where its row is made.
 */
interface ISweptRow {
  /*
   * The sweep.
   */
  sweep: HumanArmTrajectorySweep.ISwept;

  /*
   * Whether its row is made at its step's later end, other.
   */
  later: boolean;

  /*
   * The waypoint whose interval it was read over, its shape's frame.
   */
  read: number;
}
