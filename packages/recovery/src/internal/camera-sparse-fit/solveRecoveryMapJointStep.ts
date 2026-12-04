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
    prepareRecoveryMapJointBlocks(
      blocks,
      minimumRatio,
      budget,
      true,
    );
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
      ? solveRecoveryMapDesign(
          damped.rows,
          damped.right,
          0,
          0,
          budget,
        )
      : qualified;
  const cameraStep: number[] = solution.step.map(
    (value: number, at: number): number => value / cameraScales[at]!,
  );
  const pointSteps: [number, number, number][] = damped.triangular.map(
    (rows: number[][], at: number): [number, number, number] => {
      const scaled: number[] = [0, 0, 0];
      for (let row: number = 2; row >= 0; row--) {
        let right: number = rows[row]![3 + cameraWidth]!;
        for (let column: number = 0; column < cameraWidth; column++)
          right -= rows[row]![3 + column]! * solution.step[column]!;
        for (let column: number = row + 1; column < 3; column++)
          right -= rows[row]![column]! * scaled[column]!;
        scaled[row] = right / rows[row]![row]!;
      }
      return [
        scaled[0]! / pointScales[at]![0]!,
        scaled[1]! / pointScales[at]![1]!,
        scaled[2]! / pointScales[at]![2]!,
      ];
    },
  );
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
