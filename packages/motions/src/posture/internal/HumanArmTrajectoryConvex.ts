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

import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryJacobians } from "./HumanArmTrajectoryJacobians";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectoryOverlap } from "./HumanArmTrajectoryOverlap";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HumanArmTrajectoryRanges } from "./HumanArmTrajectoryRanges";
import { HumanArmTrajectorySiteError } from "./HumanArmTrajectorySiteError";
import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import { HUMAN_ARM_TRAJECTORY_CHECK } from "./HUMAN_ARM_TRAJECTORY_CHECK";
import { HUMAN_ARM_TRAJECTORY_LENGTH } from "./HUMAN_ARM_TRAJECTORY_LENGTH";
import { HUMAN_ARM_TRAJECTORY_LIFT } from "./HUMAN_ARM_TRAJECTORY_LIFT";
import { HUMAN_ARM_TRAJECTORY_PATH } from "./HUMAN_ARM_TRAJECTORY_PATH";
import { HUMAN_ARM_TRAJECTORY_ROTATION } from "./HUMAN_ARM_TRAJECTORY_ROTATION";
import { HUMAN_ARM_TRAJECTORY_SITE } from "./HUMAN_ARM_TRAJECTORY_SITE";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { readHumanArmTravelBack } from "./readHumanArmTravelBack";
import { readHumanArmTravelStep } from "./readHumanArmTravelStep";
import type { IHumanArmTrajectorySmooth } from "./IHumanArmTrajectorySmooth";
import { humanArmSmoothGradient } from "./HumanArmTrajectorySmooth";
import type { IHumanArmTrajectoryJacobiansJacobian } from "./IHumanArmTrajectoryJacobiansJacobian";
import { humanArmCarriedJacobian } from "./HumanArmTrajectoryJacobians";
import { humanArmSweepEnds } from "./HumanArmSweepGradient";
import type { IHumanArmSurfaceLiftReading } from "./IHumanArmSurfaceLiftReading";
import { humanArmTrajectoryLimitRows } from "./HumanArmTrajectoryLimits";
import { humanContactFreedomResidual } from "./humanContactFreedomResidual";
import type { HumanArmSegment } from "./HumanArmSegment";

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
   * and each constraint linearised, as soft l1 rows of weight `mu`, the domain
   * ranges too (only the trust region is hard). A pair enters only within
   * trajopt's contact distance of its bound (`HUMAN_ARM_TRAJECTORY_CHECK`,
   * the fixed `max(dist_pen) + .04` m of `problem_description.cpp` line 549 at
   * commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause; Schulman et
   * al. 2014, section IV-A, `d_check > d_safe`); every other constraint enters
   * at every convexification, as trajopt's do.
   * Parameter c: The context.
   * Parameter x: Each arm's coordinates at each waypoint.
   * Parameter at0: The iterate's evaluation.
   * Parameter mu: The penalty's weight.
   * Parameter smooth: The context's exact quadratic terms
   * (`HumanArmTrajectorySmooth.of` of this context), built once by the
   * caller.
   * Parameter fixSite: The hold's hard contact equality, at its projection or a
   * point selected within an inscribed region.
   * Returns: The subproblem in the inner waypoints' free coordinates, waypoint
   * by waypoint.
   */
  export function convexify(
    c: HumanArmTrajectoryModel.IContext,
    x: readonly (readonly number[])[][],
    at0: HumanArmTrajectoryModel.IEvaluation,
    mu: number,
    smooth: IHumanArmTrajectorySmooth,
    fixSite: boolean | "region" = false,
  ): IAutoMovieMotionHumanQuadraticProgram.IProblem {
    const at: HumanArmTrajectoryModel.IEvaluation = at0;
    const n: number = c.n;
    const width: number = c.width;
    const { vars, band }: IHumanArmTrajectorySmooth = smooth;
    let variables: number = vars;

    // The accelerations' and the anchor's terms are exact: their curvature
    // is the context's own, copied, and their gradient the iterate's.
    const p: Float64Array[] = smooth.p.map(
      (row: Float64Array): Float64Array => Float64Array.from(row),
    );
    const q: Float64Array = new Float64Array(vars);
    humanArmSmoothGradient(smooth, x, q);
    const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
    function index(a: number, k: number, f: number): number {
      return (k - 1) * width + c.offset[a]! + f;
    }
    function square(
      w: number,
      r0: number,
      idx: number[],
      coef: number[],
    ): void {
      for (let i: number = 0; i < idx.length; ++i) {
        q[idx[i]!]! += 2 * w * coef[i]! * r0;
        for (let j: number = 0; j < idx.length; ++j)
          if (idx[j]! >= idx[i]!)
            p[idx[i]!]![idx[j]! - idx[i]!]! += 2 * w * coef[i]! * coef[j]!;
      }
    }
    function inner(k: number): boolean {
      return HumanArmTrajectoryModel.inner(c, k);
    }
    // The Jacobians of every probe, the contact and the hand's rotation
    // (`HumanArmTrajectoryJacobians`).
    const jac: IHumanArmTrajectoryJacobiansJacobian[][] =
      HumanArmTrajectoryJacobians(c, x, at);
    function along(
      a: number,
      k: number,
      rows3: IAutoMovieVector3[],
      dir: IAutoMovieVector3,
      sign: number = 1,
    ): ILinear {
      return {
        idx: c.free[a]!.map((_, f: number) => index(a, k, f)),
        coef: rows3.map(
          (g: IAutoMovieVector3) => sign * AutoMovieEngineVector3.dot(g, dir),
        ),
      };
    }
    function join(...parts: ILinear[]): ILinear {
      return {
        idx: parts.flatMap((part) => part.idx),
        coef: parts.flatMap((part) => part.coef),
      };
    }
    // The motion of a point riding one of an arm's segments, per coordinate.
    function carried(
      b: number,
      k: number,
      owner: HumanArmSegment,
      p: IAutoMovieVector3,
    ): IAutoMovieVector3[] {
      return humanArmCarriedJacobian(at, jac, b, k, owner, p);
    }
    x.forEach((arm, a: number): void => {
      for (let k: number = 0; k + 1 < n; ++k) {
        // Cartesian steps and speed, read against the arm's own base
        // (`readHumanArmTravelStep`): the later point's share of a step's
        // gradient is its world Jacobian, the earlier point's that Jacobian
        // turned by the bases' relative turn.
        const before: IAutoMovieMotionHumanArmGeometry.IFrame =
          c.frames[a]![k]!;
        const after: IAutoMovieMotionHumanArmGeometry.IFrame =
          c.frames[a]![k + 1]!;
        const turn: IAutoMovieQuaternion = readHumanArmTravelBack(
          before,
          after,
        );
        // The path's probes, then the speed's not among them, each once.
        for (const probe of c.still
          ? []
          : [
              ...HUMAN_ARM_TRAJECTORY_PATH,
              ...HUMAN_ARM_TRAJECTORY_SPEED.filter(
                (speed: number): boolean =>
                  !HUMAN_ARM_TRAJECTORY_PATH.includes(speed),
              ),
            ]) {
          const d: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            readHumanArmTravelStep(
              before,
              after,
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
                      AutoMovieEngineQuaternion.rotateVector(turn, dir),
                      -1,
                    ),
                  ]
                : []),
            );
          }
          if (HUMAN_ARM_TRAJECTORY_PATH.includes(probe))
            for (const e of HumanArmTrajectoryPairs.AXES) {
              const s: ILinear = step(e);
              if (s.idx.length > 0)
                square(
                  HUMAN_ARM_TRAJECTORY_LENGTH,
                  AutoMovieEngineVector3.dot(d, e),
                  s.idx,
                  s.coef,
                );
            }
          const length: number = AutoMovieEngineVector3.length(d);
          if (HUMAN_ARM_TRAJECTORY_SPEED.includes(probe) && length > 1e-6) {
            const s: ILinear = step(
              AutoMovieEngineVector3.scale(d, 1 / length),
            );
            if (s.idx.length > 0)
              rows.push({
                key: `v|${a}|${k}|${probe}`,
                index: s.idx,
                coef: s.coef,
                l: -Infinity,
                u: HumanArmTrajectoryModel.stepLimit(c, k) - length,
                weight: mu,
              });
          }
        }
        // Swept collider probes, as the iterate's reading found them
        // (`HumanArmTrajectorySweep.links`): each
        // frame step's, both its ends already in the shape's frame at this
        // waypoint, each end's gradient carried back by its own turn.
        for (const sweep of at.swept[a]![k] ?? []) {
          const { probe, shape }: HumanArmTrajectorySweep.ISwept = sweep;
          const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
            c.frames[a]![k]!;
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
          const s0: IAutoMovieMotionHumanArmGeometry.IShape =
            frame.shapes[shape]!;
          const [ga, gb]: [IAutoMovieVector3, IAutoMovieVector3] =
            humanArmSweepEnds(s0, sweep);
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
              weight: mu,
            });
        }
      }
      for (let k: number = 1; k < n; ++k) {
        if (!inner(k)) continue;
        const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
        const placedK: IAutoMovieMotionHumanArmGeometry.IPlaced =
          at.placed[a]![k]!;
        if (site !== undefined) {
          const at: HumanArmTrajectoryPairs.ILocated =
            HumanArmTrajectoryPairs.located(
              c,
              (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                at0.placed[arm]![k]!,
              a,
              k,
              site,
            );
          const contact0: IAutoMovieVector3 = HumanArmTrajectoryPairs.pad(
            placedK,
            site.contact,
          );
          // The contact's motion, less the riding segment's motion at it: the
          // relative contact; a site that rides nothing has none.
          function relative(dir: IAutoMovieVector3): ILinear {
            const own: ILinear = along(a, k, jac[a]![k]!.pad, dir);
            if (at.on === undefined) return own;
            const b: number = at.on.arm;
            const carried: IAutoMovieVector3[] = jac[b]![k]!.segments.map(
              (column) =>
                AutoMovieEngineVector3.add(
                  column[at.on!.owner].origin,
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.cross(
                      column[at.on!.owner].omega,
                      AutoMovieEngineVector3.subtract(contact0, at.on!.origin),
                    ),
                    1000,
                  ),
                ),
            );
            return join(own, along(b, k, carried, dir, -1));
          }
          // The site's error as the evaluation reads it, convexified as
          // sco convexifies an error function (`HumanArmTrajectorySiteError`):
          // the offsets' squares (`CostFromErrFunc`, squared) and the slide's
          // excess past the region's disc (`ConstraintFromErrFunc`), each by
          // its forward-difference Jacobian.
          const error: HumanArmTrajectorySiteError.IReading =
            HumanArmTrajectorySiteError.read(
              c,
              at0.placed,
              x,
              a,
              k,
              site,
              index,
            );
          if (fixSite === "region" && site.disc > 0) {
            rows.push(
              ...HumanArmTrajectorySiteError.region(
                error,
                1000 * site.disc,
                `d|${a}|${k}`,
                variables,
              ),
            );
            variables += error.offsets.length;
          } else if (fixSite) {
            // Project the contact onto its authored disc. Each tangent
            // coordinate of that choice is fixed in the subproblem, so
            // improving clearance cannot exchange it for a site miss.
            rows.push(
              ...HumanArmTrajectorySiteError.equalities(
                error,
                1000 * site.disc,
                `d|${a}|${k}`,
              ),
            );
          } else {
            error.offsets.forEach((o: number, i: number): void => {
              square(
                HUMAN_ARM_TRAJECTORY_SITE,
                o,
                error.index,
                error.offsetRows[i]!,
              );
            });
            rows.push({
              key: `d|${a}|${k}`,
              index: error.index,
              coef: error.excessRow,
              l: -Infinity,
              u: -error.excess,
              weight: mu,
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
              weight: mu,
            });
            square(HUMAN_ARM_TRAJECTORY_LIFT, lift, v.idx, v.coef);
          }
          rows.push(
            ...humanArmTrajectoryLimitRows(c, at0, jac, a, k, site, mu, index),
          );
          if (site.rotation !== undefined) {
            // Off the asked rotation turned by the hand's twist about the
            // site's free axis (`HumanArmTrajectoryPairs.held`), and only across that axis: the
            // residual is in the hand's frame, where the axis is the site's
            // own, so a turn about it is no residual to linearise.
            const r: IAutoMovieVector3 = HumanArmTrajectoryPairs.rotationVector(
              HumanArmTrajectoryPairs.held(at, site, placedK.hand)!,
              placedK.hand,
            );
            for (const e of humanContactFreedomResidual(site.freedom) ??
              HumanArmTrajectoryPairs.AXES) {
              const v: ILinear = along(a, k, jac[a]![k]!.hand, e);
              square(
                HUMAN_ARM_TRAJECTORY_ROTATION,
                AutoMovieEngineVector3.dot(r, e),
                v.idx,
                v.coef,
              );
            }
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
            HumanArmShapes.normal(
              c.frames[a]![k]!,
              pair.shape,
              placedK.probes[pair.probe]![0],
            ),
          );
          rows.push({
            key: `c|${a}|${k}|${pair.probe}|${pair.shape}`,
            index: v.idx,
            coef: v.coef,
            l: pair.short,
            u: Infinity,
            weight: mu,
          });
          if (pair.rested)
            square(HUMAN_ARM_TRAJECTORY_LIFT, -pair.short, v.idx, v.coef);
        }
        // The body's corners in the arm's own colliders: only the arm moves,
        // so the corner's distance falls by the shape's motion along its
        // outward normal there.
        for (const pair of at.pairs[a]?.[k]?.embedded ?? []) {
          if (-pair.short > HUMAN_ARM_TRAJECTORY_CHECK) continue;
          const p: IAutoMovieVector3 = pair.point;
          const g: IAutoMovieVector3 =
            AutoMovieEnginePhysics.physicalShapeNormal(
              pair.shape.pose,
              pair.shape.shape,
              p,
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineVector3.subtract(p, pair.shape.centre),
              ),
            );
          const v: ILinear = along(a, k, carried(a, k, pair.owner, p), g, -1);
          rows.push({
            key: `i|${a}|${k}|${pair.corner}|${pair.index}`,
            index: v.idx,
            coef: v.coef,
            l: pair.short,
            u: Infinity,
            weight: mu,
          });
          if (pair.rested)
            square(HUMAN_ARM_TRAJECTORY_LIFT, -pair.short, v.idx, v.coef);
        }
        // The chart and coordinate domains, elastic, have one row owner.
        rows.push(...HumanArmTrajectoryRanges(c, a, k, arm[k]!, index, mu));
      }
    });
    // Each arm's probes clear of the other arm's own colliders as both
    // move: the probe's motion less the other segment's motion at the probe.
    if (x.length === 2)
      for (let k: number = 1; k < n; ++k)
        for (const pair of inner(k) ? (at.crossing[k] ?? []) : []) {
          if (-pair.short > HUMAN_ARM_TRAJECTORY_CHECK) continue;
          const a: number = pair.a;
          const b: number = 1 - a;
          const p: IAutoMovieVector3 = at.placed[a]![k]!.probes[pair.probe]![0];
          const g: IAutoMovieVector3 =
            AutoMovieEnginePhysics.physicalShapeNormal(
              pair.shape.pose,
              pair.shape.shape,
              p,
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineVector3.subtract(p, pair.shape.centre),
              ),
            );
          const s: ILinear = join(
            along(a, k, jac[a]![k]!.probe(pair.probe), g),
            along(b, k, carried(b, k, pair.owner, p), g, -1),
          );
          rows.push({
            key: `x|${pair.a}|${k}|${pair.probe}|${pair.bone}`,
            index: s.idx,
            coef: s.coef,
            l: pair.short,
            u: Infinity,
            weight: mu,
          });
          if (pair.rested)
            square(HUMAN_ARM_TRAJECTORY_LIFT, -pair.short, s.idx, s.coef);
        }
    if (variables === vars) return { n: vars, band, p, q, rows };
    // A still contact's auxiliary coordinates follow its joint coordinates.
    // Keep their equality rows inside the band's admitted width.
    const fullBand: number = Math.max(band, variables - 1);
    const expanded: Float64Array[] = Array.from(
      { length: variables },
      (_: unknown, i: number): Float64Array => {
        if (i < vars && band === fullBand) return p[i]!;
        const row: Float64Array = new Float64Array(fullBand + 1);
        if (i < vars) row.set(p[i]!);
        return row;
      },
    );
    const linear: Float64Array = new Float64Array(variables);
    linear.set(q);
    return { n: variables, band: fullBand, p: expanded, q: linear, rows };
  }
}

/*
 * A linear form in the subproblem's variables.
 */
interface ILinear {
  idx: number[];
  coef: number[];
}
