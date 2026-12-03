import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "./humanFootPitch";

/*
 * Fit the ankle/wrist and preserve its actual authored offset contact through
 * the existing Anderson-mixed re-aim and actual best-contact selection.
 *
 * A leg's returned seed carries the fixed point its re-aim reached
 * (`IAutoMovieSwivelSeed.aim`). A leg continuing such a seed (`continuing`)
 * starts its re-aim there, so where the ankle's reached turn changes little
 * the contact holds after one fit instead of iterating from the goal's point:
 * the warm start of a fixed-point iteration from a prepared input, as Jolt's
 * GJK takes its separating axis (JoltPhysics 7f019b7,
 * `Jolt/Geometry/GJKClosestPoint.h`, `GetClosestPoints` `ioV`). The warm
 * start is kept only where its fit lies inside the one-step bracket its seed
 * continues (`hingedSwivelNear`): there it is the same local optimum the
 * re-aim from the goal's point converges to, to the re-aim's tolerance. A fit
 * at the bracket's edge (the optimum lies further from the seed) runs the
 * re-aim from the goal's point instead, whose first fit re-centres the
 * bracket, so the warm start never changes which pose is chosen. Both starts
 * are prepared data, so a read gives the same pose at any `t` in any order.
 */
export function prepareFitHumanLimbContact(
  side: AutoMovieHumanSide,
  leg: boolean,
): (
  fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  goal: IAutoMovieHumanLimbGoal,
  fit: Fit,
  continuing?: IAutoMovieSwivelNear,
) => IAutoMovieSeededChainFit {
  const contacted: ReturnType<typeof prepareContacted> = prepareContacted(
    side,
    leg,
  );
  return (
    fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
    goal: IAutoMovieHumanLimbGoal,
    fit: Fit,
    continuing?: IAutoMovieSwivelNear,
  ): IAutoMovieSeededChainFit => {
    if (goal.contact === undefined || goal.rotation === undefined)
      return fit(goal.point);
    if (leg && continuing?.aim !== undefined) {
      const warm: IAutoMovieSeededChainFit = contacted(
        fitter,
        goal,
        goal.contact,
        goal.rotation,
        fit,
        AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, continuing.aim),
        ),
      );
      if (inside(warm.seed, continuing)) return warm;
    }
    return contacted(
      fitter,
      goal,
      goal.contact,
      goal.rotation,
      fit,
      goal.point,
    );
  };
}

/*
 * A fit of the chain to a point, its effector's reading handed to `capture`.
 */
type Fit = (
  point: IAutoMovieVector3,
  continued?: IAutoMovieSwivelNear,
  capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
) => IAutoMovieSeededChainFit;

/*
 * A fit of the chain to a point, with the effector's reading it made, if any.
 */
function captured(
  fit: Fit,
  point: IAutoMovieVector3,
  continued: IAutoMovieSwivelNear | undefined,
): ICaptured {
  const readings: IContactPrefix[] = [];
  const fitted: IAutoMovieSeededChainFit = fit(
    point,
    continued,
    (rotation, position): void => {
      readings.push({ rotation, position });
    },
  );
  return { fitted, frame: readings[readings.length - 1] };
}

/*
 * Whether a continued fit's seed lies on its seed's branch strictly inside the
 * bracket the continuation refines (`hingedSwivelNear`, a step either way for
 * each frame it spans, `AutoMovieEngineHingedArmSwivel.reach`), clear of its
 * edges by the refinement's resolution.
 */
function inside(
  seed: IAutoMovieSeededChainFit["seed"],
  continuing: IAutoMovieSwivelNear,
): boolean {
  if (seed === null || seed.branch !== continuing.branch) return false;
  const turn: number = seed.swivel - continuing.swivel;
  return (
    Math.abs(turn - 360 * Math.round(turn / 360)) <
    AutoMovieEngineHingedArmSwivel.reach(continuing) -
      2 * AutoMovieEngineHingedArmSwivel.RESOLUTION
  );
}

/*
 * The contact re-aim from a start point: the first fit there, then the
 * Anderson-mixed passes, the leg's seed carrying the fixed point it reached.
 */
function prepareContacted(
  side: AutoMovieHumanSide,
  leg: boolean,
): (
  fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  goal: IAutoMovieHumanLimbGoal,
  contact: IAutoMovieVector3,
  asked: IAutoMovieQuaternion,
  fit: Fit,
  start: IAutoMovieVector3,
) => IAutoMovieSeededChainFit {
  const bone: AutoMovieHumanoidBone =
    side === "left" ? "leftToes" : "rightToes";
  return (
    fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
    goal: IAutoMovieHumanLimbGoal,
    contact: IAutoMovieVector3,
    asked: IAutoMovieQuaternion,
    fit: Fit,
    start: IAutoMovieVector3,
  ): IAutoMovieSeededChainFit => {
    let chosen: IContactPrefix | undefined;
    let { fitted, frame }: ICaptured = captured(fit, start, undefined);
    const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(asked, contact),
    );

  // Every re-aim of the instant continues the seed its own first fit chose,
  // refined to the cold sweep's resolution: a continued fit moves its swivel
  // at most one step from its seed (`hingedSwivelNear`), so the wrist-target
  // map the iteration solves is one function of the target. Continuing each
  // pass's own result instead moved the map with every pass, and the swivel
  // crept a step a pass with the fixed point never reached (measured on a
  // coat's sleeve: 116 of 16,148 re-aims ran all 16 passes, the swivel 30
  // degrees from its seed and the contact still millimetres off).
    const seed: IAutoMovieSwivelNear | undefined =
    fitted.seed === null
      ? undefined
      : {
          ...fitted.seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        };
    let point: IAutoMovieVector3 = start;
    const history: IReaimIteration[] = [];
    let nearestRotation: IAutoMovieQuaternion | undefined;
    let nearest: IAutoMovieSeededChainFit = fitted;
    let nearestMiss: number = Infinity;
    let nearestPoint: IAutoMovieVector3 = point;

  // A current orientation changes the offset point; keep its best actual contact if mixing does not close.
    for (let i: number = 0; i < REAIM_PASSES; ++i) {
      const reached: IAutoMovieQuaternion =
      frame?.rotation ?? fitter.rotation(fitted.pose);
      const aim: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        anchor,
        AutoMovieEngineQuaternion.rotateVector(reached, contact),
      );
      const miss: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        aim,
        point,
      );
      const missSize: number = AutoMovieEngineVector3.length(miss);
      if (missSize < nearestMiss) {
        nearest = fitted;
        nearestPoint = point;
        chosen = frame;
        nearestMiss = missSize;
        if (leg) nearestRotation = reached;
      }
      if (missSize < REAIM_TOLERANCE || i === REAIM_PASSES - 1) break;
      const next: IAutoMovieVector3 = mixed(aim, miss, history);
      history.unshift({ image: aim, miss });
      if (history.length > REAIM_DEPTH) history.pop();
      point = next;
      ({ fitted, frame } = captured(fit, point, seed));
    }
    if (!leg) {
    // A projected wrist can miss the requested centre even when its orientation
    // has converged. Close the residual in the actual socket frame.
      fitted = nearest;
      point = nearestPoint;
      frame = chosen;
      nearestMiss = Infinity;
      for (let i: number = 0; i < REAIM_PASSES; ++i) {
        const achieved: IAutoMovieChainBone =
        frame === undefined
          ? fitter.effector(fitted.pose)
          : {
              worldPosition: frame.position(),
              worldRotation: frame.rotation,
            };
        const touching: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          achieved.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            achieved.worldRotation,
            contact,
          ),
        );
        const residual: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          anchor,
          touching,
        );
        const error: number = AutoMovieEngineVector3.length(residual);
        if (error >= nearestMiss) break;
        nearest = fitted;
        nearestMiss = error;
        if (error < REAIM_TOLERANCE || i === REAIM_PASSES - 1) break;
        point = AutoMovieEngineVector3.add(point, residual);
        ({ fitted, frame } = captured(fit, point, seed));
      }
      return nearest;
    }
  // The kept fit's aimed point, in the goal rotation's frame, for a fit that
  // continues this one (`IAutoMovieSwivelSeed.aim`).
    fitted =
    nearest.seed === null
      ? nearest
      : {
          ...nearest,
          seed: {
            ...nearest.seed,
            aim: AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(asked),
              AutoMovieEngineVector3.subtract(nearestPoint, goal.point),
            ),
          },
        };
    if (nearestRotation === undefined) return fitted;
    const toes: number = Math.max(
      0,
      humanFootPitch(asked) - humanFootPitch(nearestRotation),
    );
    if (toes === 0) return fitted;

    return {
      pose: {
        ...fitted.pose,
        joints: fitted.pose.joints.map(
          (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
            joint.bone === bone
              ? { ...joint, flexion: (joint.flexion ?? 0) + toes }
              : joint,
        ),
      },
      seed: fitted.seed,
      ...(fitted.value === undefined ? {} : { value: fitted.value }),
    };
  };
}

/*
 * The next target of the re-aim's fixed point `p = g(p)`, `g` the aim a fit at
 * `p` gives, by Anderson acceleration over the iterations kept, most recent
 * first (Walker and Ni 2011, "Anderson acceleration for fixed-point
 * iterations", SIAM J Numer Anal 49:1715, eq. 2.1): the residual `f = g(p) - p`
 * is taken least-squares onto the differences `f - f_j` of the kept residuals,
 * and the same combination of the images' differences `g - g_j` is taken from
 * the aim. On a three-dimensional map whose kept differences span the space
 * this is the secant (Newton) step of the map's affine model, so a map near
 * affine closes in a few passes; one kept iteration is the one-step mixing this
 * re-aim used before. The differences are orthogonalised in order (modified
 * Gram-Schmidt) and one that adds no direction is dropped; a combination that
 * is not finite or exceeds `MIXING` in any coefficient falls back to the most
 * recent difference alone, its coefficient bounded by `MIXING` as before, and
 * no kept iteration gives the plain fixed-point step, the aim.
 */
function mixed(
  aim: IAutoMovieVector3,
  miss: IAutoMovieVector3,
  history: readonly IReaimIteration[],
): IAutoMovieVector3 {
  if (history.length === 0) return aim;
  const differences: IReaimDifference[] = history.map(
    (kept: IReaimIteration): IReaimDifference => ({
      residual: AutoMovieEngineVector3.subtract(miss, kept.miss),
      image: AutoMovieEngineVector3.subtract(aim, kept.image),
    }),
  );
  function single(): IAutoMovieVector3 {
    const first: IReaimDifference = differences[0]!;
    const size: number = AutoMovieEngineVector3.dot(
      first.residual,
      first.residual,
    );
    if (size <= 1e-18) return aim;
    const mixing: number = Math.max(
      -MIXING,
      Math.min(MIXING, AutoMovieEngineVector3.dot(first.residual, miss) / size),
    );
    return AutoMovieEngineVector3.subtract(
      aim,
      AutoMovieEngineVector3.scale(first.image, mixing),
    );
  }
  if (differences.length === 1) return single();

  // Modified Gram-Schmidt on the residual differences: q_k orthonormal, r the
  // upper-triangular coefficients, a difference adding no direction dropped.
  const basis: IAutoMovieVector3[] = [];
  const kept: IReaimDifference[] = [];
  const r: number[][] = [];
  for (const difference of differences) {
    let v: IAutoMovieVector3 = difference.residual;
    const column: number[] = [];
    for (const q of basis) {
      const c: number = AutoMovieEngineVector3.dot(q, v);
      column.push(c);
      v = AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(q, c),
      );
    }
    const norm: number = AutoMovieEngineVector3.length(v);
    if (
      norm <=
      1e-9 * Math.max(1e-12, AutoMovieEngineVector3.length(difference.residual))
    )
      continue;
    column.push(norm);
    basis.push(AutoMovieEngineVector3.scale(v, 1 / norm));
    kept.push(difference);
    r.push(column);
  }
  if (kept.length <= 1) return single();

  // Back substitution of R γ = Qᵀ f.
  const n: number = kept.length;
  const gamma: number[] = new Array<number>(n).fill(0);
  for (let k: number = n - 1; k >= 0; --k) {
    let s: number = AutoMovieEngineVector3.dot(basis[k]!, miss);
    for (let j: number = k + 1; j < n; ++j) s -= r[j]![k]! * gamma[j]!;
    gamma[k] = s / r[k]![k]!;
  }
  if (gamma.some((g: number): boolean => Math.abs(g) > MIXING)) return single();
  let next: IAutoMovieVector3 = aim;
  kept.forEach((difference: IReaimDifference, k: number): void => {
    next = AutoMovieEngineVector3.subtract(
      next,
      AutoMovieEngineVector3.scale(difference.image, gamma[k]!),
    );
  });
  return next;
}

/*
 * The iterations Anderson mixing keeps: three, the map's dimension, so its kept
 * differences can span the space (provisional).
 */
const REAIM_DEPTH: number = 3;

/*
 * The largest magnitude of a mixing coefficient, the bound the one-step mixing
 * kept (provisional).
 */
const MIXING: number = 20;

/*
 * Original provisional 20-micrometre re-aim resolution, finer than every
 * contact verdict.
 */
const REAIM_TOLERANCE: number = 2e-5;

/*
 * Maximum fits per correction phase. Prior measured near-limit heel-off needs
 * up to eleven orientation fits.
 */
const REAIM_PASSES: number = 16;

/*
 * A preceding target image and its fixed-point residual for Anderson mixing.
 */
interface IReaimIteration {
  image: IAutoMovieVector3;
  miss: IAutoMovieVector3;
}

/*
 * One kept iteration's differences from the current one: of the residuals and
 * of the images.
 */
interface IReaimDifference {
  residual: IAutoMovieVector3;
  image: IAutoMovieVector3;
}

/*
 * A fit and the effector's reading it made, if any.
 */
interface ICaptured {
  fitted: IAutoMovieSeededChainFit;
  frame: IContactPrefix | undefined;
}

/*
 * Geometry supplied by the fit that made this candidate.
 */
interface IContactPrefix {
  position: () => IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
