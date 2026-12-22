import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapElimination,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointPreparation,
  IAutoMovieRecoveryMapJointStep,
} from "@automovie/interface";

import { createRecoveryMapMetric } from "./createRecoveryMapMetric";
import { prepareRecoveryMapJointBlocks } from "./prepareRecoveryMapJointBlocks";
import { solveRecoveryMapDesign } from "./solveRecoveryMapDesign";

/**
 * Compute a joint camera and landmark step from bounded original-design
 * blocks.
 */
export function solveRecoveryMapJointStep(
  blocks: readonly IAutoMovieRecoveryMapJointBlock[],
  minimumRatio: number,
  damping: number,
  budget: IAutoMovieRecoveryCameraMapBudget,
  retainMetric: boolean | undefined = false,
): IAutoMovieRecoveryMapJointStep {
  if (damping < 0) throw new Error("camera-map: bounded joint blocks required");
  const prepared: IAutoMovieRecoveryMapJointPreparation =
    prepareRecoveryMapJointBlocks(blocks, minimumRatio, budget, true);
  const cameraWidth: number = prepared.cameraWidth;
  const cameraScales: number[] = prepared.cameraScales;
  const pointScales: number[][] = prepared.pointScales;
  const minimumPointDesignRatio: number = prepared.minimumPointDesignRatio;
  const gradient: number = prepared.gradient!;
  const eliminate: IAutoMovieRecoveryMapJointPreparation["eliminate"] =
    prepared.eliminate;
  const original: IAutoMovieRecoveryMapElimination = eliminate(0);
  const qualified: IAutoMovieRecoveryMapDesignFit = solveRecoveryMapDesign(
    original.rows,
    original.right,
    minimumRatio,
    0,
    budget,
  );
  const damped: IAutoMovieRecoveryMapElimination =
    damping > 0 ? eliminate(damping) : original;
  const solution: IAutoMovieRecoveryMapDesignFit =
    damping > 0
      ? solveRecoveryMapDesign(damped.rows, damped.right, 0, 0, budget)
      : qualified;
  const solStep: readonly number[] = solution.step;
  const cameraStep: number[] = new Array<number>(solStep.length);
  for (let at: number = 0; at < solStep.length; at++)
    cameraStep[at] = solStep[at]! / cameraScales[at]!;
  const triCount: number = damped.triangular.length;
  const pointSteps: [number, number, number][] = new Array<
    [number, number, number]
  >(triCount);
  for (let at: number = 0; at < triCount; at++) {
    const rows: number[][] = damped.triangular[at]!;
    const r2: number[] = rows[2]!;
    let right2: number = r2[3 + cameraWidth]!;
    for (let column: number = 0; column < cameraWidth; column++)
      right2 -= r2[3 + column]! * solStep[column]!;
    const s2: number = right2 / r2[2]!;
    const r1: number[] = rows[1]!;
    let right1: number = r1[3 + cameraWidth]!;
    for (let column: number = 0; column < cameraWidth; column++)
      right1 -= r1[3 + column]! * solStep[column]!;
    right1 -= r1[2]! * s2;
    const s1: number = right1 / r1[1]!;
    const r0: number[] = rows[0]!;
    let right0: number = r0[3 + cameraWidth]!;
    for (let column: number = 0; column < cameraWidth; column++)
      right0 -= r0[3 + column]! * solStep[column]!;
    right0 -= r0[1]! * s1 + r0[2]! * s2;
    const s0: number = right0 / r0[0]!;
    const pScale: readonly number[] = pointScales[at]!;
    pointSteps[at] = [s0 / pScale[0]!, s1 / pScale[1]!, s2 / pScale[2]!];
  }
  return {
    cameraStep,
    pointSteps,
    cameraDesignRatio: qualified.designRatio,
    minimumPointDesignRatio,
    gradient,
    ...(retainMetric
      ? {
          metric: createRecoveryMapMetric(
            damped.triangular,
            damped.rows,
            pointScales,
            cameraScales,
            budget,
          ),
        }
      : {}),
  };
}
