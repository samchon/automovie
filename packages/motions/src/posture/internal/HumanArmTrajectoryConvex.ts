import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_CHECK } from "../../internal/arm-trajectory/solver/HUMAN_ARM_TRAJECTORY_CHECK";
import { HUMAN_ARM_TRAJECTORY_LENGTH } from "../../internal/arm-trajectory/solver/HUMAN_ARM_TRAJECTORY_LENGTH";
import { HUMAN_ARM_TRAJECTORY_LIFT } from "../../internal/arm-trajectory/solver/HUMAN_ARM_TRAJECTORY_LIFT";
import { HUMAN_ARM_TRAJECTORY_PATH } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_PATH";
import { HUMAN_ARM_TRAJECTORY_ROTATION } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_ROTATION";
import { HUMAN_ARM_TRAJECTORY_SITE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_SITE";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { prepareHumanArmShapeNormals } from "../../internal/arm-shape/HumanArmShapes";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import {
  prepareReadHumanArmTrajectorySiteError,
} from "../../internal/arm-trajectory/solver/prepareReadHumanArmTrajectorySiteError";
import {
  prepareHumanArmTrajectorySiteEqualities,
} from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectorySiteEqualities";
import type {
  IHumanArmTrajectorySiteErrorReading,
} from "../../internal/arm-trajectory/solver/IHumanArmTrajectorySiteErrorReading";
import {
  prepareHumanArmTrajectorySiteRegion,
} from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectorySiteRegion";
import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import type { IHumanArmSurfaceLiftReading } from "../../internal/arm-contact/surface/IHumanArmSurfaceLiftReading";
import type { IHumanArmTrajectoryJacobiansJacobian } from "../../internal/arm-trajectory/solver/IHumanArmTrajectoryJacobiansJacobian";
import type { IHumanArmTrajectoryJacobiansMotion } from "../../internal/arm-trajectory/solver/IHumanArmTrajectoryJacobiansMotion";
import type { IHumanArmTrajectorySmooth } from "../../internal/arm-trajectory/solver/IHumanArmTrajectorySmooth";
import { humanContactFreedomResidual } from "./humanContactFreedomResidual";
import { prepareHumanArmCarriedJacobian } from "../../internal/arm-trajectory/solver/prepareHumanArmCarriedJacobian";
import { prepareHumanArmSmoothGradient } from "../../internal/arm-trajectory/solver/prepareHumanArmSmoothGradient";
import { prepareHumanArmSweepEnds } from "./prepareHumanArmSweepEnds";
import { prepareHumanArmTrajectoryJacobians } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryJacobians";
import { prepareHumanArmTrajectoryLimitRows } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryLimitRows";
import { prepareHumanArmTrajectoryRanges } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryRanges";
import { prepareReadHumanArmTravelStep } from "./prepareReadHumanArmTravelStep";
import { readHumanArmTravelBack } from "../../internal/arm-trajectory/timing/readHumanArmTravelBack";

/*
 * The convex subproblem of an arms' trajectory about an iterate
 * (`HumanArmTrajectoryModel`), TrajOpt's: the objective's quadratic model and
 * each constraint linearised by the Jacobians of the probes, the contact and
 * the hand's rotation (`HumanArmTrajectoryJacobians`): each coordinate's
 * segment twists, every point moving with its segment as a rigid body (Schulman
 * et al. 2014, a pair's distance linearised along its normal on the point
 * Jacobian).
 */
export namespace HumanArmTrajectoryConvex {
  /*
   * The convex subproblem about an iterate: the objective's quadratic model
   * (exact in the accelerations, Gauss-Newton in the steps and the rotation)
   * and each elastic constraint linearised as a unit-weight l1 row, the domain
   * ranges too. The solve supplies their shared penalty. A pair enters only within
   * trajopt's contact distance of its bound (`HUMAN_ARM_TRAJECTORY_CHECK`,
   * the fixed `max(dist_pen) + .04` m of `problem_description.cpp` line 549 at
   * commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause; Schulman et
   * al. 2014, section IV-A, `d_check > d_safe`); every other constraint enters
   * at every convexification, as trajopt's do.
   * Parameter c: The context.
   * Parameter smooth: The context's exact quadratic terms
   * (`HumanArmTrajectorySmooth.of` of this context), built once by the
   * caller.
   * Parameter fixSite: The hold's hard contact equality, at its projection or a
   * point selected within an inscribed region.
   * Returns: The reader of the subproblem in the inner waypoints' free
   * coordinates, waypoint by waypoint, at each arm's coordinates at each
   * waypoint and the iterate's evaluation.
   */
  export function prepareConvexify(
    c: HumanArmTrajectoryModel.IContext,
    smooth: IHumanArmTrajectorySmooth,
    fixSite: boolean | "region" = false,
  ): (
    x: readonly (readonly number[])[][],
    at0: HumanArmTrajectoryModel.IEvaluation,
  ) => IProblem {
    const n: number = c.n;
    const width: number = c.width;
    const { vars, band }: IHumanArmTrajectorySmooth = smooth;
    function index(a: number, k: number, f: number): number {
      return (k - 1) * width + c.offset[a]! + f;
    }
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    const stepLimit: ReturnType<
      typeof HumanArmTrajectoryModel.prepareStepLimit
    > = HumanArmTrajectoryModel.prepareStepLimit(c);
    const jacobians: ReturnType<typeof prepareHumanArmTrajectoryJacobians> =
      prepareHumanArmTrajectoryJacobians(c);
    const gradient: ReturnType<typeof prepareHumanArmSmoothGradient> =
      prepareHumanArmSmoothGradient(smooth);
    // Each arm's domain rows by waypoint.
    const ranges: readonly ReturnType<
      typeof prepareHumanArmTrajectoryRanges
    >[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): ReturnType<typeof prepareHumanArmTrajectoryRanges> =>
        prepareHumanArmTrajectoryRanges(c, a, index),
    );
    // What every subproblem reads of each arm at each waypoint: its variables,
    // how a step's gradient is turned back to the waypoint it starts at, its
    // segments' motions and its task.
    const waypoints: readonly (readonly IWaypoint[])[] = c.frames.map(
      (
        frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
        a: number,
      ): IWaypoint[] =>
        frames.map(
          (
            frame: IAutoMovieMotionHumanArmGeometry.IFrame,
            k: number,
          ): IWaypoint => {
            const site: HumanArmTrajectoryModel.ISite | undefined =
              c.sites[a]![k];
            const among: readonly number[] = HumanArmTrajectoryModel.pairShapes(
              c,
              a,
              k,
            );
            const ends: (SweepEnds | undefined)[] = [];
            for (const shape of c.still ? [] : among)
              ends[shape] = prepareHumanArmSweepEnds(frame.shapes[shape]!);
            return {
              normals: prepareHumanArmShapeNormals(frame, among),
              ends,
              idx: c.free[a]!.map((_: number, f: number): number =>
                index(a, k, f),
              ),
              turn:
                k + 1 < n
                  ? readHumanArmTravelBack(frame, frames[k + 1]!)
                  : undefined,
              travel:
                c.still || k + 1 >= n
                  ? undefined
                  : prepareReadHumanArmTravelStep(frame, frames[k + 1]!),
              task:
                site === undefined || !inner(k)
                  ? undefined
                  : {
                      site,
                      locate: HumanArmTrajectoryPairs.prepareLocated(c, a)(
                        k,
                        site,
                      ),
                      pad: HumanArmTrajectoryPairs.preparePad(site.contact),
                      read: prepareReadHumanArmTrajectorySiteError(
                        c,
                        a,
                        index,
                      )(k, site),
                      equalities: prepareHumanArmTrajectorySiteEqualities(
                        1000 * site.disc,
                        `d|${a}|${k}`,
                      ),
                      held:
                        site.rotation === undefined
                          ? undefined
                          : HumanArmTrajectoryPairs.prepareHeld(site),
                      limits: prepareHumanArmTrajectoryLimitRows(
                        c,
                        a,
                        k,
                        site,
                        index,
                      ),
                      residual:
                        site.rotation === undefined
                          ? []
                          : (humanContactFreedomResidual(site.freedom) ??
                            HumanArmTrajectoryPairs.AXES),
                    },
            };
          },
        ),
    );
    const probes: readonly IProbe[] = c.still ? [] : PROBES;
    return (
      x: readonly (readonly number[])[][],
      at0: HumanArmTrajectoryModel.IEvaluation,
    ): IProblem => {
      const at: HumanArmTrajectoryModel.IEvaluation = at0;
      let variables: number = vars;
      const regions: number[][] = [];

      // The objective's squared linear forms, added to the curvature and the
      // gradient once they are all read, in their order.
      const squares: ISquare[] = [];
      const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
      // The Jacobians of every probe, the contact and the hand's rotation
      // (`HumanArmTrajectoryJacobians`).
      const jac: IHumanArmTrajectoryJacobiansJacobian[][] = jacobians(x, at);
      function along(
        a: number,
        k: number,
        rows3: IAutoMovieVector3[],
        dir: IAutoMovieVector3,
        sign: number = 1,
      ): ILinear {
        return {
          idx: waypoints[a]![k]!.idx,
          coef: rows3.map(
            (g: IAutoMovieVector3) => sign * AutoMovieEngineVector3.dot(g, dir),
          ),
        };
      }
      for (let a: number = 0; a < x.length; ++a) {
        const arm: readonly (readonly number[])[] = x[a]!;
        for (let k: number = 0; k + 1 < n; ++k) {
          // Cartesian steps and speed, read against the arm's own base
          // (`prepareReadHumanArmTravelStep`): the later point's share of a step's
          // gradient is its world Jacobian, the earlier point's that Jacobian
          // turned by the bases' relative turn.
          const { travel, turn, ends }: IWaypoint = waypoints[a]![k]!;
          for (const { probe, path, speed } of probes) {
            const d: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
              travel!(
                at.placed[a]![k]!.probes[probe]![0],
                at.placed[a]![k + 1]!.probes[probe]![0],
              ),
              1000,
            );
            function step(dir: IAutoMovieVector3): ILinear {
              return join(
                ...(inner(k + 1)
                  ? [along(a, k + 1, jac[a]![k + 1]!.probe(probe), dir)]
                  : []),
                ...(inner(k)
                  ? [
                      along(
                        a,
                        k,
                        jac[a]![k]!.probe(probe),
                        AutoMovieEngineQuaternion.rotateVector(turn!, dir),
                        -1,
                      ),
                    ]
                  : []),
              );
            }
            if (path)
              for (const e of HumanArmTrajectoryPairs.AXES) {
                const s: ILinear = step(e);
                if (s.idx.length > 0)
                  squares.push({
                    weight: HUMAN_ARM_TRAJECTORY_LENGTH,
                    residual: AutoMovieEngineVector3.dot(d, e),
                    ...s,
                  });
              }
            const length: number = AutoMovieEngineVector3.length(d);
            if (speed && length > 1e-6) {
              const s: ILinear = step(
                AutoMovieEngineVector3.scale(d, 1 / length),
              );
              if (s.idx.length > 0)
                rows.push({
                  key: `v|${a}|${k}|${probe}`,
                  index: s.idx,
                  coef: s.coef,
                  l: -Infinity,
                  u: stepLimit(k) - length,
                  weight: 1,
                });
            }
          }
          // Swept collider probes, as the iterate's reading found them
          // (`HumanArmTrajectorySweep.prepareLinks`): each
          // frame step's, both its ends already in the shape's frame at this
          // waypoint, each end's gradient carried back by its own turn.
          for (const sweep of at.swept[a]![k] ?? []) {
            const { probe, shape }: HumanArmTrajectorySweep.ISwept = sweep;
            const start: number = sweep.from;
            const other: number = sweep.other;
            const d0: number = 1000 * sweep.clear;
            const lower: number = 1000 * sweep.lower;
            // A step clear of its allowance gives no row: each of its ends lies
            // no nearer the shape than the step does, the step's distance the
            // least over its points.
            if (d0 - lower > HUMAN_ARM_TRAJECTORY_CHECK) continue;

            // The swept distance's gradient in each end, exact: the distance
            // is the least over the segment of a point's distance, so by the
            // envelope theorem it moves with the segment's own nearest point,
            // along the shape's outward normal there, which the two ends carry
            // in the shares of that point's place between them (TrajOpt's
            // continuous-time gradient, Schulman et al. 2014, section IV-C).
            const [ga, gb]: [IAutoMovieVector3, IAutoMovieVector3] =
              ends[shape]!(sweep);
            const s: ILinear = join(
              ...(inner(start)
                ? [along(a, start, jac[a]![start]!.probe(probe), ga)]
                : []),
              ...(inner(other)
                ? [along(a, other, jac[a]![other]!.probe(probe), gb)]
                : []),
            );
            if (s.idx.length > 0)
              rows.push({
                key: `w|${a}|${start}|${probe}|${shape}`,
                index: s.idx,
                coef: s.coef,
                l: lower - d0,
                u: Infinity,
                weight: 1,
              });
          }
        }
        for (let k: number = 1; k < n; ++k) {
          if (!inner(k)) continue;
          const { normals, task }: IWaypoint = waypoints[a]![k]!;
          const placedK: IAutoMovieMotionHumanArmGeometry.IPlaced =
            at.placed[a]![k]!;
          const carried: ReturnType<typeof prepareHumanArmCarriedJacobian> =
            prepareHumanArmCarriedJacobian(placedK, jac[a]![k]!);
          if (task !== undefined) {
            const { site, limits, residual, locate, pad, read, equalities, held }: ITask =
              task;
            const located: HumanArmTrajectoryPairs.ILocated = locate(
              (b: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                at0.placed[b]![k]!,
            );
            const contact0: IAutoMovieVector3 = pad(placedK);
            // The contact's motion, less the riding segment's motion at it: the
            // relative contact; a site that rides nothing has none.
            function relative(dir: IAutoMovieVector3): ILinear {
              const own: ILinear = along(a, k, jac[a]![k]!.pad, dir);
              if (located.on === undefined) return own;
              const { arm: b, owner, origin } = located.on;
              const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                contact0,
                origin,
              );
              const ridden: IAutoMovieVector3[] = jac[b]![k]!.segments.map(
                (column): IAutoMovieVector3 => {
                  const moved: IHumanArmTrajectoryJacobiansMotion =
                    owner === "upper"
                      ? column.upper
                      : owner === "lower"
                        ? column.lower
                        : column.hand;
                  return AutoMovieEngineVector3.add(
                    moved.origin,
                    AutoMovieEngineVector3.scale(
                      AutoMovieEngineVector3.cross(moved.omega, offset),
                      1000,
                    ),
                  );
                },
              );
              return join(own, along(b, k, ridden, dir, -1));
            }
            // The site's error as the evaluation reads it, convexified as
            // sco convexifies an error function (`prepareReadHumanArmTrajectorySiteError`):
            // the offsets' squares (`CostFromErrFunc`, squared) and the slide's
            // excess past the region's disc (`ConstraintFromErrFunc`), each by
            // its forward-difference Jacobian.
            const error: IHumanArmTrajectorySiteErrorReading = read(
              at0.placed,
              x,
            );
            if (fixSite === "region" && site.disc > 0) {
              rows.push(
                ...prepareHumanArmTrajectorySiteRegion(
                  1000 * site.disc,
                  `d|${a}|${k}`,
                  variables,
                )(error),
              );
              const block: number[] = (regions[k] ??= []);
              for (let i: number = 0; i < error.offsets.length; ++i)
                block.push(variables + i);
              variables += error.offsets.length;
            } else if (fixSite) {
              // Project the contact onto its authored disc. Each tangent
              // coordinate of that choice is fixed in the subproblem, so
              // improving clearance cannot exchange it for a site miss.
              rows.push(...equalities(error));
            } else {
              error.offsets.forEach((o: number, i: number): void => {
                squares.push({
                  weight: HUMAN_ARM_TRAJECTORY_SITE,
                  residual: o,
                  idx: error.index,
                  coef: error.offsetRows[i]!,
                });
              });
              rows.push({
                key: `d|${a}|${k}`,
                index: error.index,
                coef: error.excessRow,
                l: -Infinity,
                u: -error.excess,
                weight: 1,
              });
            }
            const surface: IHumanArmSurfaceLiftReading | undefined =
              at0.lifts[a]![k];
            if (surface !== undefined) {
              const v: ILinear = relative(surface.normal);
              const lift: number = 1000 * surface.metres;
              rows.push({
                key: `l|${a}|${k}`,
                index: v.idx,
                coef: v.coef,
                l: -lift,
                u: Infinity,
                weight: 1,
              });
              squares.push({
                weight: HUMAN_ARM_TRAJECTORY_LIFT,
                residual: lift,
                ...v,
              });
            }
            rows.push(...limits(at0, jac, 1));
            if (site.rotation !== undefined) {
              // Off the asked rotation turned by the hand's twist about the
              // site's free axis (`HumanArmTrajectoryPairs.prepareHeld`), and only across that axis: the
              // residual is in the hand's frame, where the axis is the site's
              // own, so a turn about it is no residual to linearise.
              const r: IAutoMovieVector3 =
                HumanArmTrajectoryPairs.rotationVector(
                  held!(located, placedK.hand)!,
                  placedK.hand,
                );
              for (const e of residual)
                squares.push({
                  weight: HUMAN_ARM_TRAJECTORY_ROTATION,
                  residual: AutoMovieEngineVector3.dot(r, e),
                  ...along(a, k, jac[a]![k]!.hand, e),
                });
            }
          }
          // One row per segment and shape, its deepest probe's at the
          // waypoint (TrajOpt's per-link pair at a timestep, its distance at
          // the closest points); the trajectory between waypoints is the sweeps'
          // rows above, one per frame step.
          for (const pair of at.pairs[a]?.[k]?.deepest ?? []) {
            if (-pair.short > HUMAN_ARM_TRAJECTORY_CHECK) continue;
            const v: ILinear = along(
              a,
              k,
              jac[a]![k]!.probe(pair.probe),
              normals[pair.shape]!(placedK.probes[pair.probe]![0]),
            );
            rows.push({
              key: `c|${a}|${k}|${pair.probe}|${pair.shape}`,
              index: v.idx,
              coef: v.coef,
              l: pair.short,
              u: Infinity,
              weight: 1,
            });
            if (pair.rested)
              squares.push({
                weight: HUMAN_ARM_TRAJECTORY_LIFT,
                residual: -pair.short,
                ...v,
              });
          }
          // Only the arm moves. Use its signed contact's direction at the
          // moving witness, or the opposite of its outward normal for a
          // fixed corner read against the arm's shape.
          for (const pair of at.pairs[a]?.[k]?.embedded ?? []) {
            if (-pair.short > HUMAN_ARM_TRAJECTORY_CHECK) continue;
            const p: IAutoMovieVector3 = pair.point;
            const g: IAutoMovieVector3 =
              pair.direction ??
              AutoMovieEnginePhysics.preparePhysicalShapeNormal(
                pair.shape.shape,
              )(pair.shape.pose)(
                p,
                AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.subtract(p, pair.shape.centre),
                ),
              );
            const v: ILinear = along(
              a,
              k,
              carried(pair.owner, p),
              g,
              pair.direction === undefined ? -1 : 1,
            );
            rows.push({
              key: `i|${a}|${k}|${pair.corner}|${pair.index}`,
              index: v.idx,
              coef: v.coef,
              l: pair.short,
              u: Infinity,
              weight: 1,
            });
            if (pair.rested)
              squares.push({
                weight: HUMAN_ARM_TRAJECTORY_LIFT,
                residual: -pair.short,
                ...v,
              });
          }
          // The chart and coordinate domains, elastic, have one row owner.
          rows.push(...ranges[a]!(k, arm[k]!, 1));
        }
      }
      // Each arm's probes clear of the other arm's own colliders as both
      // move: the probe's motion less the other segment's motion at the probe.
      if (x.length === 2)
        for (let k: number = 1; k < n; ++k)
          for (const pair of inner(k) ? (at.crossing[k] ?? []) : []) {
            if (-pair.short > HUMAN_ARM_TRAJECTORY_CHECK) continue;
            const a: number = pair.a;
            const b: number = 1 - a;
            const p: IAutoMovieVector3 =
              at.placed[a]![k]!.probes[pair.probe]![0];
            const g: IAutoMovieVector3 =
              AutoMovieEnginePhysics.preparePhysicalShapeNormal(
                pair.shape.shape,
              )(pair.shape.pose)(
                p,
                AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.subtract(p, pair.shape.centre),
                ),
              );
            const s: ILinear = join(
              along(a, k, jac[a]![k]!.probe(pair.probe), g),
              along(
                b,
                k,
                prepareHumanArmCarriedJacobian(
                  at.placed[b]![k]!,
                  jac[b]![k]!,
                )(pair.owner, p),
                g,
                -1,
              ),
            );
            rows.push({
              key: `x|${pair.a}|${k}|${pair.probe}|${pair.bone}`,
              index: s.idx,
              coef: s.coef,
              l: pair.short,
              u: Infinity,
              weight: 1,
            });
            if (pair.rested)
              squares.push({
                weight: HUMAN_ARM_TRAJECTORY_LIFT,
                residual: -pair.short,
                ...s,
              });
          }

      // The accelerations' and the anchor's terms are exact: their curvature
      // is the context's own, copied, and their gradient the iterate's.
      const p: Float64Array[] = smooth.p.map(
        (row: Float64Array): Float64Array => Float64Array.from(row),
      );
      const q: Float64Array = gradient(x, new Float64Array(vars));
      for (const { weight, residual, idx, coef } of squares)
        for (let i: number = 0; i < idx.length; ++i) {
          q[idx[i]!]! += 2 * weight * coef[i]! * residual;
          for (let j: number = 0; j < idx.length; ++j)
            if (idx[j]! >= idx[i]!)
              p[idx[i]!]![idx[j]! - idx[i]!]! +=
                2 * weight * coef[i]! * coef[j]!;
        }
      if (variables === vars) return { n: vars, band, p, q, rows };
      // Each region coordinate couples only to its own waypoint. Put it
      // directly after both arms' joint coordinates at that waypoint.
      const order: number[] = [];
      let next: number = 0;
      for (let k: number = 1; inner(k); ++k) {
        for (let i: number = 0; i < width; ++i)
          order[(k - 1) * width + i] = next++;
        for (const region of regions[k] ?? []) order[region] = next++;
      }
      const interleaved: IAutoMovieMotionHumanQuadraticProgram.IRow[] =
        rows.map((row) => ({
          ...row,
          index: row.index.map((i: number): number => order[i]!),
        }));
      let fullBand: number = 0;
      for (const { index } of interleaved)
        if (index.length > 1)
          fullBand = Math.max(fullBand, Math.max(...index) - Math.min(...index));
      for (let i: number = 0; i < vars; ++i)
        for (let off: number = 1; off <= band && i + off < vars; ++off)
          if (p[i]![off] !== 0)
            fullBand = Math.max(fullBand, order[i + off]! - order[i]!);
      const expanded: Float64Array[] = Array.from(
        { length: variables },
        (): Float64Array => new Float64Array(fullBand + 1),
      );
      const linear: Float64Array = new Float64Array(variables);
      for (let i: number = 0; i < vars; ++i) {
        const at: number = order[i]!;
        linear[at] = q[i]!;
        for (let off: number = 0; off <= band && i + off < vars; ++off)
          if (p[i]![off] !== 0)
            expanded[at]![order[i + off]! - at] = p[i]![off]!;
      }
      return {
        n: variables,
        band: fullBand,
        p: expanded,
        q: linear,
        rows: interleaved,
        order,
      };
    };
  }

  /** The arm subproblem and the original-to-interleaved variable map. */
  export interface IProblem extends IAutoMovieMotionHumanQuadraticProgram.IProblem {
    /** Joint steps precede auxiliary coordinates in the original order. */
    order?: readonly number[];
  }
}

/*
 * Linear forms one after another.
 */
function join(...parts: readonly ILinear[]): ILinear {
  return {
    idx: parts.flatMap((part: ILinear): readonly number[] => part.idx),
    coef: parts.flatMap((part: ILinear): number[] => part.coef),
  };
}

/*
 * A probe whose travel the subproblem reads.
 */
interface IProbe {
  /*
   * The probe.
   */
  probe: number;

  /*
   * Whether its travel is of the path's objective.
   */
  path: boolean;

  /*
   * Whether its travel is bounded.
   */
  speed: boolean;
}

/*
 * The path's probes, then the speed's not among them, each once.
 */
const PROBES: readonly IProbe[] = [
  ...HUMAN_ARM_TRAJECTORY_PATH.map(
    (probe: number): IProbe => ({
      probe,
      path: true,
      speed: HUMAN_ARM_TRAJECTORY_SPEED.some(
        (speed: number): boolean => speed === probe,
      ),
    }),
  ),
  ...HUMAN_ARM_TRAJECTORY_SPEED.filter((speed: number): boolean =>
    HUMAN_ARM_TRAJECTORY_PATH.every((path: number): boolean => path !== speed),
  ).map((probe: number): IProbe => ({ probe, path: false, speed: true })),
];

/*
 * What every subproblem reads of one arm at one waypoint.
 */
interface IWaypoint {
  /*
   * Its shapes' outward normals, at the shape's index.
   */
  normals: ReturnType<typeof prepareHumanArmShapeNormals>;

  /*
   * A sweep's gradients in its two ends off each of its shapes, at the shape's
   * index.
   */
  ends: readonly (SweepEnds | undefined)[];

  /*
   * Its variables.
   */
  idx: readonly number[];

  /*
   * The turn of a direction at the next waypoint back to this one's base; none
   * at the last.
   */
  turn: IAutoMovieQuaternion | undefined;

  /*
   * A probe's step from this waypoint to the next, in this waypoint's base;
   * none at the last or on a still configuration.
   */
  travel: ReturnType<typeof prepareReadHumanArmTravelStep> | undefined;

  /*
   * Its task; none off the hold.
   */
  task: ITask | undefined;
}

/*
 * A sweep's gradients in its two ends.
 */
type SweepEnds = ReturnType<typeof prepareHumanArmSweepEnds>;

/*
 * An arm's task at a hold waypoint.
 */
interface ITask {
  /*
   * The site.
   */
  site: HumanArmTrajectoryModel.ISite;

  /*
   * Its task points' rows.
   */
  limits: ReturnType<typeof prepareHumanArmTrajectoryLimitRows>;

  /*
   * The axes the hand's turn off its site is read along.
   */
  residual: readonly IAutoMovieVector3[];

  /*
   * The site as the arms placed put it.
   */
  locate: ReturnType<ReturnType<typeof HumanArmTrajectoryPairs.prepareLocated>>;

  /*
   * The contact's point on an arm placed.
   */
  pad: ReturnType<typeof HumanArmTrajectoryPairs.preparePad>;

  /*
   * The site's error as the evaluation reads it, at the arms placed and the
   * iterate.
   */
  read: ReturnType<
    ReturnType<typeof prepareReadHumanArmTrajectorySiteError>
  >;

  /*
   * The site's equality rows from its error.
   */
  equalities: ReturnType<typeof prepareHumanArmTrajectorySiteEqualities>;

  /*
   * The rotation the hand is held at, none for a site that asks none.
   */
  held: ReturnType<typeof HumanArmTrajectoryPairs.prepareHeld> | undefined;
}

/*
 * The square of a linear form about the iterate, a term of the objective.
 */
interface ISquare extends ILinear {
  /*
   * Its weight.
   */
  weight: number;

  /*
   * The form's value at the iterate.
   */
  residual: number;
}

/*
 * A linear form in the subproblem's variables.
 */
interface ILinear {
  idx: readonly number[];
  coef: number[];
}
