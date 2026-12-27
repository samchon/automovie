import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapElimination,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointPreparation,
  IAutoMovieRecoveryMapJointStep,
} from "@automovie/interface";

import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import type { IRecoveryMapJointModel } from "./IRecoveryMapJointModel";
import { createRecoveryMapMetric } from "./createRecoveryMapMetric";
import { prepareRecoveryMapJointBlocks } from "./prepareRecoveryMapJointBlocks";

/**
 * Factor bounded original-design blocks once and solve them for any damping.
 *
 * Landmarks never share a residual, so each is eliminated alone and only the
 * cameras are solved together. A map whose cameras are all known has no camera
 * column and every landmark is solved by itself.
 */
export function factorRecoveryMapJointStep(
  blocks: readonly IAutoMovieRecoveryMapJointBlock[],
  minimumRatio: number,
  budget: IAutoMovieRecoveryCameraMapBudget,
): IRecoveryMapJointModel {
  const { cameraWidth, cameraScales, pointScales, minimumPointDesignRatio, gradient, eliminate }: IAutoMovieRecoveryMapJointPreparation =
    prepareRecoveryMapJointBlocks(blocks, minimumRatio, budget, true);
  const original: IAutoMovieRecoveryMapElimination = eliminate(0);
  const qualified: IRecoveryDesignStep | null =
    cameraWidth === 0
      ? null
      : factorRecoveryDesignStep(original, minimumRatio, budget);
  const cameraDesignRatio: number = qualified?.designRatio ?? 1;
  function solve(
    damping: number,
    retainMetric: boolean = false,
  ): IRecoveryLeastSquaresStep<IAutoMovieRecoveryMapJointStep> {
    if (damping < 0)
      throw new Error("camera-map: nonnegative damping required");
    const eliminated: IAutoMovieRecoveryMapElimination = damping > 0
      ? eliminate(damping)
      : original;
    // The damping rows are part of the eliminated design already.
    const cameras: readonly number[] =
      qualified === null
        ? []
        : (damping > 0 ? factorRecoveryDesignStep(eliminated, 0, budget) : qualified).solve(0).step;
    let length: number = recoveryNorm(cameras);
    let predicted: number = 0;
    const cameraStep: number[] = cameras.map(
      (value: number, at: number): number => value / cameraScales[at]!,
    );
    const pointSteps: [number, number, number][] = eliminated.triangular.map(
      (rows: number[][], at: number): [number, number, number] => {
        const point: [number, number, number] = [0, 0, 0];
        for (let axis: number = 2; axis >= 0; axis--) {
          const row: number[] = rows[axis]!;
          let right: number = row[3 + cameraWidth]!;
          for (let column: number = 0; column < cameraWidth; column++)
            right -= row[3 + column]! * cameras[column]!;
          for (let column: number = axis + 1; column < 3; column++)
            right -= row[column]! * point[column]!;
          point[axis] = right / row[axis]!;
          length = AutoMovieGeometryMath.hypot(length, point[axis]!);
        }
        const scales: readonly number[] = pointScales[at]!;
        const step: [number, number, number] = [point[0] / scales[0]!, point[1] / scales[1]!, point[2] / scales[2]!];
        const block: IAutoMovieRecoveryMapJointBlock = blocks[at]!;
        for (let row: number = 0; row < block.right.length; row++) {
          const local: readonly number[] = block.pointRows[row]!;
          const camera: readonly number[] = block.cameraRows[row]!;
          let change: number = local[0]! * step[0] + local[1]! * step[1] + local[2]! * step[2];
          for (let column: number = 0; column < cameraWidth; column++)
            change += camera[column]! * cameraStep[column]!;
          predicted += change * (block.right[row]! - change / 2);
        }
        return step;
      },
    );
    return {
      length,
      predicted,
      step: {
        cameraStep,
        pointSteps,
        cameraDesignRatio,
        minimumPointDesignRatio,
        gradient: gradient!,
        ...(retainMetric
          ? { metric: createRecoveryMapMetric(eliminated.triangular, eliminated.rows, pointScales, cameraScales) }
          : {}),
      },
    };
  }
  return {
    gradient: gradient!,
    cameraDesignRatio,
    minimumPointDesignRatio,
    solve,
  };
}
