import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
  IAutoMovieRecoveryPoseModelCreation,
  IAutoMovieRecoveryPoseResidualsLinearize,
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";

import { createRecoveryPoseModel } from "../camera-calibration/createRecoveryPoseModel";
import { stepRecoveryRelativePose } from "../camera-calibration/stepRecoveryRelativePose";
import {
  linearizeRecoveryPoseResiduals,
} from "../camera-sparse-fit/linearizeRecoveryPoseResiduals";
import {
  measureRecoveryEpipolarErrors,
} from "../image-calibration/measureRecoveryEpipolarErrors";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/** Refine one calibrated relative pose on an unchanged paired pixel subset. */
export function refineRecoveryCameraPose(
  initial: IAutoMovieRecoveryCameraPoseRefinement.IInitial,
  firstPoints: readonly (readonly [number, number])[],
  secondPoints: readonly (readonly [number, number])[],
  first: IAutoMovieRecoveryCameraChartCreation.IResult,
  second: IAutoMovieRecoveryCameraChartCreation.IResult,
  policy: IAutoMovieRecoveryCameraPoseRefinement.IPolicy,
): IAutoMovieRecoveryCameraPoseRefinement.IResult {
  if (
    firstPoints.length !== secondPoints.length ||
    firstPoints.length < 8 ||
    policy.lossScalePx <= 0
  )
    throw new Error(
      "camera-refinement: fixed paired subset and positive loss scale required",
    );
  let pose: IRefineRecoveryCameraPose = {
    rotation: initial.rotation.slice(),
    translation: [...initial.translation],
  };
  function costOf(residuals: readonly number[]): number {
    let sum: number = 0;
    for (const residual of residuals) {
      const absolute: number = Math.abs(residual);
      // Rationalizing sqrt(1+z^2)-1 preserves the small-residual loss.
      sum +=
        absolute *
        (absolute / (Math.hypot(1, residual / policy.lossScalePx) + 1));
    }
    return sum;
  }
  let model: IAutoMovieRecoveryPoseModelCreation.IResult =
    createRecoveryPoseModel(pose, first, second);
  let linear: IAutoMovieRecoveryPoseResidualsLinearize.IResult =
    linearizeRecoveryPoseResiduals(model, firstPoints, secondPoints);
  let cost: number = costOf(linear.residuals);
  const initialCost: number = cost;
  let damping: number = 1e-3;
  let iterations: number = 0,
    acceptedSteps: number = 0,
    minimumLocalDesignRatio: number = Infinity;
  let termination: IAutoMovieRecoveryCameraPoseRefinement.IResult["termination"] =
    "iteration-budget";
  let prepared: IRefineRecoveryCameraPosePrepared | null = null;
  const options: IAutoMovieSingularMatrixBudget = {
    maxEntries: Math.max(25, 5 * (firstPoints.length + 5)),
    maxSweeps: policy.maxSweeps,
    orthogonalityTolerance: 1e-12,
  };
  for (; iterations < policy.maxIterations; iterations++) {
    if (prepared === null) {
      const count: number = linear.residuals.length;
      const weighted: number[][] = new Array<number[]>(count);
      const right: number[] = new Array<number>(count);
      let s0: number = 0;
      let s1: number = 0;
      let s2: number = 0;
      let s3: number = 0;
      let s4: number = 0;
      for (let at: number = 0; at < count; at++) {
        const res: number = linear.residuals[at]!;
        const weight: number =
          1 / Math.sqrt(Math.hypot(1, res / policy.lossScalePx));
        const jRow: readonly number[] = linear.jacobian[at]!;
        const r0: number = jRow[0]! * weight;
        const r1: number = jRow[1]! * weight;
        const r2: number = jRow[2]! * weight;
        const r3: number = jRow[3]! * weight;
        const r4: number = jRow[4]! * weight;
        weighted[at] = [r0, r1, r2, r3, r4];
        right[at] = -res * weight;
        s0 = Math.hypot(s0, r0);
        s1 = Math.hypot(s1, r1);
        s2 = Math.hypot(s2, r2);
        s3 = Math.hypot(s3, r3);
        s4 = Math.hypot(s4, r4);
      }
      if (s0 <= 0 || s1 <= 0 || s2 <= 0 || s3 <= 0 || s4 <= 0)
        throw new RecoverySolverRefusal(
          "singular",
          "camera-refinement: unresolved local parameter direction",
        );
      const scales: number[] = [s0, s1, s2, s3, s4];
      const rows: number[][] = new Array<number[]>(count);
      for (let at: number = 0; at < count; at++) {
        const wRow: number[] = weighted[at]!;
        rows[at] = [
          wRow[0]! / s0,
          wRow[1]! / s1,
          wRow[2]! / s2,
          wRow[3]! / s3,
          wRow[4]! / s4,
        ];
      }
      const rank: IAutoMovieSingularDecomposition =
        AutoMovieGeometryMath.decomposeSingularMatrix(rows, options);
      const ratio: number = rank.singularValues[4]! / rank.singularValues[0]!;
      if (rank.singularValues[0] === 0 || ratio < policy.minimumDesignRatio)
        throw new RecoverySolverRefusal("singular", "camera-refinement: rank-degenerate local pose design");
      minimumLocalDesignRatio = Math.min(minimumLocalDesignRatio, ratio);
      let gradient: number = 0;
      for (let column: number = 0; column < 5; column++) {
        let component: number = 0;
        for (let at: number = 0; at < count; at++)
          component += rows[at]![column]! * right[at]!;
        gradient = Math.max(gradient, Math.abs(component));
      }
      prepared = { rows, right, scales, gradient };
    }
    if (prepared.gradient <= 1e-8) {
      termination = "gradient";
      break;
    }
    const rootDamping: number = Math.sqrt(damping);
    const augmented: number[][] = prepared.rows.slice();
    augmented.push(
      [rootDamping, 0, 0, 0, 0],
      [0, rootDamping, 0, 0, 0],
      [0, 0, rootDamping, 0, 0],
      [0, 0, 0, rootDamping, 0],
      [0, 0, 0, 0, rootDamping],
    );
    const factors: IAutoMovieSingularDecomposition =
      AutoMovieGeometryMath.decomposeSingularMatrix(augmented, options);
    let ss0: number = 0;
    let ss1: number = 0;
    let ss2: number = 0;
    let ss3: number = 0;
    let ss4: number = 0;
    const rightLen: number = prepared.right.length;
    for (let component: number = 0; component < 5; component++) {
      const leftCol: readonly number[] = factors.leftColumns[component]!;
      let projection: number = 0;
      for (let row: number = 0; row < rightLen; row++)
        projection += leftCol[row]! * prepared.right[row]!;
      const coefficient: number =
        projection / factors.singularValues[component]!;
      const rightCol: readonly number[] = factors.rightColumns[component]!;
      ss0 += rightCol[0]! * coefficient;
      ss1 += rightCol[1]! * coefficient;
      ss2 += rightCol[2]! * coefficient;
      ss3 += rightCol[3]! * coefficient;
      ss4 += rightCol[4]! * coefficient;
    }
    const step: number[] = [
      ss0 / prepared.scales[0]!,
      ss1 / prepared.scales[1]!,
      ss2 / prepared.scales[2]!,
      ss3 / prepared.scales[3]!,
      ss4 / prepared.scales[4]!,
    ];
    const candidate: typeof pose = stepRecoveryRelativePose(
      pose,
      model.tangent,
      step,
    );
    const candidateModel: IAutoMovieRecoveryPoseModelCreation.IResult =
      createRecoveryPoseModel(candidate, first, second);
    const errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
      measureRecoveryEpipolarErrors(
        candidateModel.matrix,
        firstPoints,
        secondPoints,
      );
    let nextCost: number = 0;
    for (let i: number = 0; i < errors.length; i++) {
      const err = errors[i];
      if (err === null || err === undefined)
        throw new RecoverySolverRefusal("nonfinite", "camera-refinement: undefined trial pixel objective");
      const residual: number = err.signedSampsonPx;
      const absolute: number = Math.abs(residual);
      nextCost +=
        absolute *
        (absolute / (Math.hypot(1, residual / policy.lossScalePx) + 1));
    }
    if (nextCost < cost) {
      const decrease: number = cost - nextCost;
      pose = candidate;
      model = candidateModel;
      cost = nextCost;
      acceptedSteps++;
      damping /= 3;
      if (damping <= 0)
        throw new RecoverySolverRefusal(
          "stalled",
          "camera-refinement: damping is no longer representable",
        );
      if (Math.hypot(step[0]!, step[1]!, step[2]!, step[3]!, step[4]!) <= 1e-8) {
        termination = "step";
        iterations++;
        break;
      }
      if (decrease <= 1e-8 * Math.max(1, cost)) {
        termination = "cost";
        iterations++;
        break;
      }
      linear = linearizeRecoveryPoseResiduals(model, firstPoints, secondPoints);
      prepared = null;
    } else {
      damping *= 10;
    }
  }
  return {
    ...pose,
    fundamental: model.matrix,
    converged: termination !== "iteration-budget",
    termination,
    iterations,
    acceptedSteps,
    initialCost,
    finalCost: cost,
    minimumLocalDesignRatio,
  };
}

interface IRefineRecoveryCameraPose {
  rotation: number[];
  translation: [number, number, number];
}

interface IRefineRecoveryCameraPosePrepared {
  rows: number[][];
  right: number[];
  scales: number[];
  gradient: number;
}
