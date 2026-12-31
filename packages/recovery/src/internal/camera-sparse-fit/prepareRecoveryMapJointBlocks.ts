import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapElimination,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointPreparation,
} from "../contracts";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Prepare the original point blocks and the gauge-fixed reduced camera
 * design. Camera rows are empty where every camera is known.
 */
export function prepareRecoveryMapJointBlocks(
  blocks: readonly IAutoMovieRecoveryMapJointBlock[],
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
  measureGradient: boolean,
): IAutoMovieRecoveryMapJointPreparation {
  const cameraWidth: number = blocks[0]?.cameraRows[0]?.length ?? -1;
  const localWidth: number = cameraWidth + 4;
  if (cameraWidth < 0) throw new Error("camera-map: joint blocks required");
  const cameraScales: number[] = new Array<number>(cameraWidth).fill(0);
  const pointScales: number[][] = [];
  let minimumPointDesignRatio: number = Infinity,
    gradient: number = 0;
  for (const block of blocks) {
    if (
      block.right.length < 4 ||
      block.right.length % 2 !== 0 ||
      block.pointRows.length !== block.right.length ||
      block.cameraRows.length !== block.right.length
    )
      throw new RecoverySolverRefusal(
        "missingEvidence",
        "camera-map: at least two complete observations per landmark required",
      );
    const scales: number[] = [0, 0, 0];
    for (let row: number = 0; row < block.right.length; row++) {
      if (
        block.pointRows[row]!.length !== 3 ||
        block.cameraRows[row]!.length !== cameraWidth
      )
        throw new Error("camera-map: point/camera Jacobian blocks required");
      for (let column: number = 0; column < 3; column++)
        scales[column] = AutoMovieGeometryMath.hypot(
          scales[column]!,
          block.pointRows[row]![column]!,
        );
      for (let column: number = 0; column < cameraWidth; column++)
        cameraScales[column] = AutoMovieGeometryMath.hypot(
          cameraScales[column]!,
          block.cameraRows[row]![column]!,
        );
    }
    if (scales.some((value: number): boolean => value <= 0))
      throw new RecoverySolverRefusal("singular", "camera-map: unresolved landmark direction");
    const rowCount: number = block.right.length;
    const pointRows: number[][] = new Array<number[]>(rowCount);
    const s0: number = scales[0]!;
    const s1: number = scales[1]!;
    const s2: number = scales[2]!;
    for (let r: number = 0; r < rowCount; r++) {
      const pr: number[] = block.pointRows[r]!;
      pointRows[r] = [pr[0]! / s0, pr[1]! / s1, pr[2]! / s2];
    }
    const factors: IAutoMovieSingularDecomposition =
      decomposeRecoveryMatrix(pointRows, budget.maxSingularSweeps);
    const ratio: number =
      factors.singularValues[2]! / factors.singularValues[0]!;
    if (ratio < minimumRatio)
      throw new RecoverySolverRefusal("singular", "camera-map: rank-degenerate landmark block");
    if (ratio < minimumPointDesignRatio) minimumPointDesignRatio = ratio;
    if (measureGradient) {
      let g0: number = 0,
        g1: number = 0,
        g2: number = 0;
      for (let r: number = 0; r < rowCount; r++) {
        const pr: number[] = pointRows[r]!;
        const rhsVal: number = block.right[r]!;
        g0 += pr[0]! * rhsVal;
        g1 += pr[1]! * rhsVal;
        g2 += pr[2]! * rhsVal;
      }
      const a0: number = Math.abs(g0);
      const a1: number = Math.abs(g1);
      const a2: number = Math.abs(g2);
      if (a0 > gradient) gradient = a0;
      if (a1 > gradient) gradient = a1;
      if (a2 > gradient) gradient = a2;
    }
    pointScales.push(scales);
  }
  if (cameraScales.some((value: number): boolean => value <= 0))
    throw new RecoverySolverRefusal("singular", "camera-map: unresolved joint camera direction");
  if (measureGradient) {
    for (let column: number = 0; column < cameraWidth; column++) {
      let component: number = 0;
      for (const block of blocks)
        for (let row: number = 0; row < block.right.length; row++)
          component +=
            (block.cameraRows[row]![column]! / cameraScales[column]!) *
            block.right[row]!;
      gradient = Math.max(gradient, Math.abs(component));
    }
  }
  // Damping appends point rows only, so the camera support of a landmark is the
  // same for every damping of this linearization.
  const activeColumns: number[][] = blocks.map(
    (block: IAutoMovieRecoveryMapJointBlock): number[] => {
      const active: number[] = [];
      for (let c: number = 0; c < cameraWidth; c++)
        for (let r: number = 0; r < block.right.length; r++)
          if (block.cameraRows[r]![c] !== 0) {
            active.push(c);
            break;
          }
      return active;
    },
  );
  function eliminate(amount: number): IAutoMovieRecoveryMapElimination {
    if (amount < 0)
      throw new Error("camera-map: admitted elimination damping required");
    const reduced: number[][] = [],
      right: number[] = [],
      triangular: number[][][] = [];
    const sqrtAmount: number = amount > 0 ? Math.sqrt(amount) : 0;
    for (let at: number = 0; at < blocks.length; at++) {
      const block: (typeof blocks)[number] = blocks[at]!;
      const pScales: number[] = pointScales[at]!;
      const ps0: number = pScales[0]!;
      const ps1: number = pScales[1]!;
      const ps2: number = pScales[2]!;
      const rLen: number = block.right.length;
      const totalLocalRows: number = amount > 0 ? rLen + 3 : rLen;
      const rows: number[][] = new Array<number[]>(totalLocalRows);
      for (let r: number = 0; r < rLen; r++) {
        const out: number[] = new Array<number>(localWidth);
        const pr: number[] = block.pointRows[r]!;
        const cr: number[] = block.cameraRows[r]!;
        out[0] = pr[0]! / ps0;
        out[1] = pr[1]! / ps1;
        out[2] = pr[2]! / ps2;
        for (let c: number = 0; c < cameraWidth; c++)
          out[3 + c] = cr[c]! / cameraScales[c]!;
        out[3 + cameraWidth] = block.right[r]!;
        rows[r] = out;
      }
      if (amount > 0) {
        for (let column: number = 0; column < 3; column++) {
          const dampRow: number[] = new Array<number>(localWidth).fill(0);
          dampRow[column] = sqrtAmount;
          rows[rLen + column] = dampRow;
        }
      }
      // Givens rotations touch only the camera columns this landmark observes.
      const activeCols: number[] = activeColumns[at]!;
      const m: number = activeCols.length;
      const rhsCol: number = 3 + cameraWidth;
      for (let column: number = 0; column < 3; column++) {
        const pivotRow: number[] = rows[column]!;
        for (let row: number = totalLocalRows - 1; row > column; row--) {
          const curRow: number[] = rows[row]!;
          const b: number = curRow[column]!;
          if (b === 0) continue;
          const a: number = pivotRow[column]!;
          const norm: number = AutoMovieGeometryMath.hypot(a, b),
            cosine: number = a / norm,
            sine: number = b / norm;
          for (let index: number = column; index < 3; index++) {
            const first: number = pivotRow[index]!,
              second: number = curRow[index]!;
            pivotRow[index] = cosine * first + sine * second;
            curRow[index] = -sine * first + cosine * second;
          }
          for (let k: number = 0; k < m; k++) {
            const index: number = 3 + activeCols[k]!;
            const first: number = pivotRow[index]!,
              second: number = curRow[index]!;
            pivotRow[index] = cosine * first + sine * second;
            curRow[index] = -sine * first + cosine * second;
          }
          const firstRhs: number = pivotRow[rhsCol]!,
            secondRhs: number = curRow[rhsCol]!;
          pivotRow[rhsCol] = cosine * firstRhs + sine * secondRhs;
          curRow[rhsCol] = -sine * firstRhs + cosine * secondRhs;
        }
      }
      triangular.push([rows[0]!, rows[1]!, rows[2]!]);
      for (let r: number = 3; r < totalLocalRows; r++) {
        const row: number[] = rows[r]!;
        reduced.push(row.slice(3, 3 + cameraWidth));
        right.push(row[3 + cameraWidth]!);
      }
    }
    if (amount > 0) {
      for (let row: number = 0; row < cameraWidth; row++) {
        const dampRow: number[] = new Array<number>(cameraWidth).fill(0);
        dampRow[row] = sqrtAmount;
        reduced.push(dampRow);
        right.push(0);
      }
    }
    return { rows: reduced, right, triangular };
  }
  return {
    cameraWidth,
    cameraScales,
    pointScales,
    minimumPointDesignRatio,
    gradient: measureGradient ? gradient : null,
    eliminate,
  };
}
