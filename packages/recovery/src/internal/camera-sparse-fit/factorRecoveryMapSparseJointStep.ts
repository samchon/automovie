import type {
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapJointStep,
} from "../contracts";

import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapJointModel } from "./IRecoveryMapJointModel";
import type { IRecoveryMapSparseBlock } from "./IRecoveryMapSparseBlock";

/**
 * Factor sparse landmark blocks once and solve them for any damping via compact
 * per-landmark elimination and Schur-complement accumulation (`O(O * k^2 + C^3)`).
 *
 * Each landmark is eliminated only across the `k << C` camera blocks that
 * observe it. When the reduced camera system is well-conditioned, Cholesky
 * solves both the rank-qualified triangular factor and damped LM trials directly
 * on the `cameraWidth x cameraWidth` Schur complement; ill-conditioned camera
 * designs fall back to exact orthogonal QR+SVD so rank checks never lose
 * precision to normal-equation squaring.
 */
export function factorRecoveryMapSparseJointStep(
  blocks: readonly IRecoveryMapSparseBlock[],
  cameraWidth: number,
  minimumRatio: number,
  budget: IAutoMovieRecoveryCameraMapBudget,
): IRecoveryMapJointModel {
  if (blocks.length === 0 || cameraWidth < 0)
    throw new Error("camera-map: joint blocks required");

  const cameraScales: Float64Array = new Float64Array(cameraWidth);
  const pointScales: Float64Array[] = new Array<Float64Array>(blocks.length);
  const blockActiveCols: Int32Array[] = new Array<Int32Array>(blocks.length);
  const blockObsLocalStarts: Int32Array[] = new Array<Int32Array>(
    blocks.length,
  );
  const colToLocal: Int32Array = new Int32Array(cameraWidth).fill(-1);

  let minimumPointDesignRatio: number = Infinity;
  let gradient: number = 0;
  const cameraGradient: Float64Array = new Float64Array(cameraWidth);

  for (let bIdx: number = 0; bIdx < blocks.length; bIdx++) {
    const block: IRecoveryMapSparseBlock = blocks[bIdx]!;
    const obsCount: number = block.observationCount;
    const rowCount: number = obsCount * 2;
    if (obsCount < 2 || block.right.length !== rowCount)
      throw new RecoverySolverRefusal(
        "missingEvidence",
        "camera-map: at least two complete observations per landmark required",
      );

    let s0: number = 0;
    let s1: number = 0;
    let s2: number = 0;
    const pRows: Float64Array = block.pointRows;
    for (let r: number = 0; r < rowCount; r++) {
      const off: number = r * 3;
      s0 = hypotFast(s0, pRows[off]!);
      s1 = hypotFast(s1, pRows[off + 1]!);
      s2 = hypotFast(s2, pRows[off + 2]!);
    }
    if (s0 <= 0 || s1 <= 0 || s2 <= 0)
      throw new RecoverySolverRefusal(
        "singular",
        "camera-map: unresolved landmark direction",
      );

    const normalizedPointRows: number[][] = new Array<number[]>(rowCount);
    let g0: number = 0;
    let g1: number = 0;
    let g2: number = 0;
    for (let r: number = 0; r < rowCount; r++) {
      const off: number = r * 3;
      const p0: number = pRows[off]! / s0;
      const p1: number = pRows[off + 1]! / s1;
      const p2: number = pRows[off + 2]! / s2;
      normalizedPointRows[r] = [p0, p1, p2];
      const rhs: number = block.right[r]!;
      g0 += p0 * rhs;
      g1 += p1 * rhs;
      g2 += p2 * rhs;
    }
    const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
      normalizedPointRows,
      budget.maxSingularSweeps,
    );
    const ratio: number =
      factors.singularValues[2]! / factors.singularValues[0]!;
    if (ratio < minimumRatio)
      throw new RecoverySolverRefusal(
        "singular",
        "camera-map: rank-degenerate landmark block",
      );
    if (ratio < minimumPointDesignRatio) minimumPointDesignRatio = ratio;
    const ga0: number = Math.abs(g0);
    const ga1: number = Math.abs(g1);
    const ga2: number = Math.abs(g2);
    if (ga0 > gradient) gradient = ga0;
    if (ga1 > gradient) gradient = ga1;
    if (ga2 > gradient) gradient = ga2;

    const scales: Float64Array = new Float64Array(3);
    scales[0] = s0;
    scales[1] = s1;
    scales[2] = s2;
    pointScales[bIdx] = scales;

    // Collect distinct active camera columns for this landmark and accumulate camera scales & raw gradient.
    const activeList: number[] = [];
    const obsLocalStarts: Int32Array = new Int32Array(obsCount);
    const camVals: Float64Array = block.cameraValues;
    for (let o: number = 0; o < obsCount; o++) {
      const camOffset: number = block.cameraOffsets[o]!;
      const camSize: number = block.cameraSizes[o]!;
      if (camSize === 0) {
        obsLocalStarts[o] = -1;
        continue;
      }
      const valStart: number = block.cameraValueStarts[o]!;
      const rhs0: number = block.right[o * 2]!;
      const rhs1: number = block.right[o * 2 + 1]!;
      let firstLocal: number = colToLocal[camOffset]!;
      if (firstLocal === -1) {
        firstLocal = activeList.length;
        for (let c: number = 0; c < camSize; c++) {
          const col: number = camOffset + c;
          colToLocal[col] = activeList.length;
          activeList.push(col);
        }
      }
      obsLocalStarts[o] = firstLocal;
      for (let c: number = 0; c < camSize; c++) {
        const col: number = camOffset + c;
        const v0: number = camVals[valStart + c]!;
        const v1: number = camVals[valStart + camSize + c]!;
        cameraScales[col] = hypotFast(
          hypotFast(cameraScales[col]!, v0),
          v1,
        );
        cameraGradient[col] = cameraGradient[col]! + v0 * rhs0 + v1 * rhs1;
      }
    }
    for (let i: number = 0; i < activeList.length; i++)
      colToLocal[activeList[i]!] = -1;
    blockActiveCols[bIdx] = Int32Array.from(activeList);
    blockObsLocalStarts[bIdx] = obsLocalStarts;
  }

  for (let c: number = 0; c < cameraWidth; c++) {
    const scale: number = cameraScales[c]!;
    if (scale <= 0)
      throw new RecoverySolverRefusal(
        "singular",
        "camera-map: unresolved joint camera direction",
      );
    const gAbs: number = Math.abs(cameraGradient[c]! / scale);
    if (gAbs > gradient) gradient = gAbs;
  }

  interface IEliminatedSparse {
    readonly triangular: readonly Float64Array[];
    readonly schur: Float64Array;
    readonly schurRhs: Float64Array;
    /** Populated lazily only when exact QR fallback is required. */
    readonly reducedRows: number[][] | null;
    readonly reducedRight: number[] | null;
  }

  // Reusable scratch buffers for damped LM trials (strictly closure-local;
  // `original` owns its own buffers so damping === 0 is never overwritten).
  const dampedSchurBuf: Float64Array = new Float64Array(
    cameraWidth * cameraWidth,
  );
  const dampedSchurRhsBuf: Float64Array = new Float64Array(cameraWidth);
  const dampedScalesBuf: Float64Array = new Float64Array(cameraWidth);
  const scaledDampedBuf: Float64Array = new Float64Array(
    cameraWidth * cameraWidth,
  );
  const scaledRhsBuf: Float64Array = new Float64Array(cameraWidth);
  const cholLowerBuf: Float64Array = new Float64Array(
    cameraWidth * cameraWidth,
  );
  const cholYBuf: Float64Array = new Float64Array(cameraWidth);
  const dampedTriangularBuf: Float64Array[] = blocks.map(
    (_: IRecoveryMapSparseBlock, bIdx: number): Float64Array =>
      new Float64Array(3 * (3 + blockActiveCols[bIdx]!.length + 1)),
  );
  let elimWork: Float64Array = new Float64Array(0);

  /**
   * Eliminate all landmark point unknowns over ONLY each landmark's active
   * camera columns (`O(O * k^2)`), accumulating the compact Schur complement.
   */
  function eliminateSparse(
    amount: number,
    collectDenseRows: boolean,
    prior?: IEliminatedSparse,
  ): IEliminatedSparse {
    const sqrtAmount: number = amount > 0 ? Math.sqrt(amount) : 0;
    const reuseDamped: boolean = prior !== undefined;
    const triangular: Float64Array[] = reuseDamped
      ? dampedTriangularBuf
      : new Array<Float64Array>(blocks.length);
    const schur: Float64Array = reuseDamped
      ? dampedSchurBuf
      : new Float64Array(cameraWidth * cameraWidth);
    const schurRhs: Float64Array = reuseDamped
      ? dampedSchurRhsBuf
      : new Float64Array(cameraWidth);
    if (prior !== undefined) {
      schur.set(prior.schur);
      schurRhs.set(prior.schurRhs);
    }
    const reducedRows: number[][] | null = collectDenseRows ? [] : null;
    const reducedRight: number[] | null = collectDenseRows ? [] : null;

    for (let bIdx: number = 0; bIdx < blocks.length; bIdx++) {
      const block: IRecoveryMapSparseBlock = blocks[bIdx]!;
      const activeCols: Int32Array = blockActiveCols[bIdx]!;
      const m: number = activeCols.length;
      const localWidth: number = 3 + m + 1;
      const rLen: number = reuseDamped ? 3 : block.observationCount * 2;
      const totalRows: number = amount > 0 ? rLen + 3 : rLen;
      const needed: number = totalRows * localWidth;
      if (elimWork.length < needed) elimWork = new Float64Array(needed);
      const work: Float64Array = elimWork;
      // The previous residual rows have no point coefficients. Only the
      // three pivot rows participate when we append the damping rows.
      if (prior !== undefined) {
        work.set(prior.triangular[bIdx]!);
        work.fill(0, 3 * localWidth, needed);
      } else {
        const obsLocalStarts: Int32Array = blockObsLocalStarts[bIdx]!;
        const obsCount: number = block.observationCount;
        work.fill(0, 0, needed);

        const pScales: Float64Array = pointScales[bIdx]!;
        const invPs0: number = 1 / pScales[0]!;
        const invPs1: number = 1 / pScales[1]!;
        const invPs2: number = 1 / pScales[2]!;
        const pRows: Float64Array = block.pointRows;
        const camVals: Float64Array = block.cameraValues;

        for (let o: number = 0; o < obsCount; o++) {
          const r0: number = o * 2;
          const r1: number = r0 + 1;
          const off0: number = r0 * localWidth;
          const off1: number = r1 * localWidth;
          const pOff0: number = r0 * 3;
          const pOff1: number = r1 * 3;
          work[off0] = pRows[pOff0]! * invPs0;
          work[off0 + 1] = pRows[pOff0 + 1]! * invPs1;
          work[off0 + 2] = pRows[pOff0 + 2]! * invPs2;
          work[off1] = pRows[pOff1]! * invPs0;
          work[off1 + 1] = pRows[pOff1 + 1]! * invPs1;
          work[off1 + 2] = pRows[pOff1 + 2]! * invPs2;

          const camSize: number = block.cameraSizes[o]!;
          if (camSize > 0) {
            const camOffset: number = block.cameraOffsets[o]!;
            const localStart: number = 3 + obsLocalStarts[o]!;
            const valStart: number = block.cameraValueStarts[o]!;
            for (let c: number = 0; c < camSize; c++) {
              const invScale: number = 1 / cameraScales[camOffset + c]!;
              work[off0 + localStart + c] = camVals[valStart + c]! * invScale;
              work[off1 + localStart + c] =
                camVals[valStart + camSize + c]! * invScale;
            }
          }
          work[off0 + 3 + m] = block.right[r0]!;
          work[off1 + 3 + m] = block.right[r1]!;
        }
      }

      if (amount > 0) {
        work[rLen * localWidth] = sqrtAmount;
        work[(rLen + 1) * localWidth + 1] = sqrtAmount;
        work[(rLen + 2) * localWidth + 2] = sqrtAmount;
      }

      // Overflow-safe Givens QR to eliminate the 3 point columns across ONLY
      // the 3 + m + 1 active columns using exact IEEE-754 Math.sqrt.
      for (let col: number = 0; col < 3; col++) {
        const pivotOff: number = col * localWidth;
        for (let row: number = totalRows - 1; row > (reuseDamped ? 2 : col); row--) {
          const curOff: number = row * localWidth;
          const b: number = work[curOff + col]!;
          if (b === 0) continue;
          const a: number = work[pivotOff + col]!;
          const aa: number = Math.abs(a);
          const ab: number = Math.abs(b);
          let cosine: number;
          let sine: number;
          if (aa >= ab) {
            const t: number = b / a;
            const u: number = Math.sqrt(1 + t * t);
            const sign: number = a < 0 ? -1 : 1;
            cosine = sign / u;
            sine = (sign * t) / u;
          } else {
            const t: number = a / b;
            const u: number = Math.sqrt(1 + t * t);
            const sign: number = b < 0 ? -1 : 1;
            sine = sign / u;
            cosine = (sign * t) / u;
          }
          for (let j: number = col; j < localWidth; j++) {
            const first: number = work[pivotOff + j]!;
            const second: number = work[curOff + j]!;
            work[pivotOff + j] = cosine * first + sine * second;
            work[curOff + j] = -sine * first + cosine * second;
          }
        }
      }

      // Copy the 3 upper-triangular rows for back-substitution.
      if (reuseDamped) triangular[bIdx]!.set(work.subarray(0, 3 * localWidth));
      else triangular[bIdx] = work.slice(0, 3 * localWidth);

      // Accumulate the reduced camera rows directly into the compact Schur complement.
      for (let row: number = 3; row < totalRows; row++) {
        const rowOff: number = row * localWidth;
        const rhs: number = work[rowOff + 3 + m]!;
        if (collectDenseRows) {
          const dense: number[] = new Array<number>(cameraWidth).fill(0);
          for (let a: number = 0; a < m; a++)
            dense[activeCols[a]!] = work[rowOff + 3 + a]!;
          reducedRows!.push(dense);
          reducedRight!.push(rhs);
        }
        for (let a: number = 0; a < m; a++) {
          const va: number = work[rowOff + 3 + a]!;
          if (va === 0) continue;
          const ga: number = activeCols[a]!;
          schurRhs[ga] = schurRhs[ga]! + va * rhs;
          const sRowOff: number = ga * cameraWidth;
          for (let b: number = a; b < m; b++) {
            const vb: number = work[rowOff + 3 + b]!;
            if (vb === 0) continue;
            const gb: number = activeCols[b]!;
            const prod: number = va * vb;
            if (ga <= gb) {
              schur[sRowOff + gb] = schur[sRowOff + gb]! + prod;
            } else {
              schur[gb * cameraWidth + ga] =
                schur[gb * cameraWidth + ga]! + prod;
            }
          }
        }
      }
    }

    // Symmetrize upper triangle of Schur complement into lower triangle.
    for (let i: number = 0; i < cameraWidth; i++) {
      if (amount > 0)
        schur[i * cameraWidth +
        i] = schur[i * cameraWidth +
        i]! + amount;
      for (let j: number = i + 1; j < cameraWidth; j++)
        schur[j * cameraWidth + i] = schur[i * cameraWidth + j]!;
    }
    if (collectDenseRows && amount > 0) {
      for (let row: number = 0; row < cameraWidth; row++) {
        const dampRow: number[] = new Array<number>(cameraWidth).fill(0);
        dampRow[row] = sqrtAmount;
        reducedRows!.push(dampRow);
        reducedRight!.push(0);
      }
    }

    return { triangular, schur, schurRhs, reducedRows, reducedRight };
  }

  // Initial undamped elimination and rank qualification.
  const original: IEliminatedSparse = eliminateSparse(0, false);
  let cameraDesignRatio: number = 1;
  let originalScaledLower: Float64Array | null = null;
  let originalReducedScales: Float64Array | null = null;
  let originalFallback: IRecoveryDesignStep | null = null;

  if (cameraWidth > 0) {
    // Check column norms of reduced camera design directly from diagonal of Schur complement.
    const reducedScales: Float64Array = new Float64Array(cameraWidth);
    for (let c: number = 0; c < cameraWidth; c++) {
      const diag: number = original.schur[c * cameraWidth + c]!;
      if (diag > 0) {
        reducedScales[c] = Math.sqrt(diag);
      } else {
        throw new RecoverySolverRefusal(
          "singular",
          "camera-map: unresolved local direction",
        );
      }
    }
    // Scale normal matrix to unit-norm columns and attempt fast Cholesky upper factor R.
    const scaledSchur: Float64Array = new Float64Array(
      cameraWidth * cameraWidth,
    );
    for (let i: number = 0; i < cameraWidth; i++) {
      const invI: number = 1 / reducedScales[i]!;
      for (let j: number = i; j < cameraWidth; j++) {
        const v: number =
          (original.schur[i * cameraWidth + j]! * invI) / reducedScales[j]!;
        scaledSchur[i * cameraWidth + j] = v;
        scaledSchur[j * cameraWidth + i] = v;
      }
    }
    const factor: { readonly lower: Float64Array; readonly ratio: number } | null =
      choleskyLower(scaledSchur, cameraWidth);
    let acceptedCholesky: boolean = false;
    if (factor !== null && factor.ratio >= 1e-4) {
      // R = L^T has the same singular values as the column-normalized reduced design
      // up to O(eps * cond^2) from normal-equation squaring; only trust it when
      // cond <= 1e4 (eps * cond^2 <= 2.2e-8), otherwise fall back to orthogonal QR+SVD.
      const rRows: number[][] = new Array<number[]>(cameraWidth);
      for (let i: number = 0; i < cameraWidth; i++) {
        const row: number[] = new Array<number>(cameraWidth).fill(0);
        for (let j: number = i; j < cameraWidth; j++)
          row[j] = factor.lower[j * cameraWidth + i]!;
        rRows[i] = row;
      }
      const rank: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
        rRows,
        budget.maxSingularSweeps,
      );
      const rRatio: number =
        rank.singularValues[cameraWidth - 1]! / rank.singularValues[0]!;
      if (rRatio >= 1e-4) {
        cameraDesignRatio = rRatio;
        if (cameraDesignRatio < minimumRatio)
          throw new RecoverySolverRefusal(
            "singular",
            "camera-map: rank-degenerate local design",
          );
        originalScaledLower = factor.lower;
        originalReducedScales = reducedScales;
        acceptedCholesky = true;
      }
    }
    if (!acceptedCholesky) {
      // Ill-conditioned or near-singular camera design: fall back to exact orthogonal QR+SVD.
      const exact: IEliminatedSparse = eliminateSparse(0, true);
      originalFallback = factorRecoveryDesignStep(
        { rows: exact.reducedRows!, right: exact.reducedRight! },
        minimumRatio,
        budget,
      );
      cameraDesignRatio = originalFallback.designRatio;
    }
  }

  function solve(
    damping: number,
  ): IRecoveryLeastSquaresStep<IAutoMovieRecoveryMapJointStep> {
    if (damping < 0)
      throw new Error("camera-map: nonnegative damping required");
    let eliminated: IEliminatedSparse =
      damping > 0 ? eliminateSparse(damping, false, original) : original;

    let cameras: readonly number[];
    if (cameraWidth === 0) {
      cameras = [];
    } else if (damping === 0) {
      if (originalScaledLower !== null && originalReducedScales !== null) {
        for (let c: number = 0; c < cameraWidth; c++)
          scaledRhsBuf[c] = original.schurRhs[c]! / originalReducedScales[c]!;
        const scaledSol: number[] = solveCholesky(
          originalScaledLower,
          scaledRhsBuf,
          cholYBuf,
          cameraWidth,
        );
        for (let c: number = 0; c < cameraWidth; c++)
          scaledSol[c] = scaledSol[c]! / originalReducedScales[c]!;
        cameras = scaledSol;
      } else {
        cameras = originalFallback!.solve(0).step;
      }
    } else {
      // Equilibrate the damped Schur complement before Cholesky and require
      // diagonal conditioning >= 1e-4 so normal-equation squaring stays well
      // within binary64 accuracy; otherwise fall back to orthogonal QR+SVD.
      let positiveDiag: boolean = true;
      for (let c: number = 0; c < cameraWidth; c++) {
        const diag: number = eliminated.schur[c * cameraWidth + c]!;
        if (diag > 0) {
          dampedScalesBuf[c] = Math.sqrt(diag);
        } else {
          positiveDiag = false;
          break;
        }
      }
      let solvedDamped: number[] | null = null;
      if (positiveDiag) {
        for (let i: number = 0; i < cameraWidth; i++) {
          const invI: number = 1 / dampedScalesBuf[i]!;
          for (let j: number = i; j < cameraWidth; j++) {
            const v: number =
              (eliminated.schur[i * cameraWidth + j]! * invI) /
              dampedScalesBuf[j]!;
            scaledDampedBuf[i * cameraWidth + j] = v;
            scaledDampedBuf[j * cameraWidth + i] = v;
          }
        }
        const ratio: number | null = choleskyLowerInto(
          scaledDampedBuf,
          cholLowerBuf,
          cameraWidth,
        );
        if (ratio !== null && ratio >= 1e-4) {
          for (let c: number = 0; c < cameraWidth; c++)
            scaledRhsBuf[c] = eliminated.schurRhs[c]! / dampedScalesBuf[c]!;
          const sol: number[] = solveCholesky(
            cholLowerBuf,
            scaledRhsBuf,
            cholYBuf,
            cameraWidth,
          );
          for (let c: number = 0; c < cameraWidth; c++)
            sol[c] = sol[c]! / dampedScalesBuf[c]!;
          solvedDamped = sol;
        }
      }
      if (solvedDamped !== null) {
        cameras = solvedDamped;
      } else {
        eliminated = eliminateSparse(damping, true);
        cameras = factorRecoveryDesignStep(
          { rows: eliminated.reducedRows!, right: eliminated.reducedRight! },
          0,
          budget,
        ).solve(0).step;
      }
    }

    let length: number = 0;
    for (let c: number = 0; c < cameraWidth; c++)
      length = hypotFast(length, cameras[c]!);
    let predicted: number = 0;
    const cameraStep: number[] = new Array<number>(cameraWidth);
    for (let c: number = 0; c < cameraWidth; c++)
      cameraStep[c] = cameras[c]! / cameraScales[c]!;

    const pointSteps: [number, number, number][] = new Array<
      [number, number, number]
    >(blocks.length);

    for (let bIdx: number = 0; bIdx < blocks.length; bIdx++) {
      const activeCols: Int32Array = blockActiveCols[bIdx]!;
      const m: number = activeCols.length;
      const localWidth: number = 3 + m + 1;
      const tri: Float64Array = eliminated.triangular[bIdx]!;
      let p0: number = 0;
      let p1: number = 0;
      let p2: number = 0;
      for (let axis: number = 2; axis >= 0; axis--) {
        const rowOff: number = axis * localWidth;
        let rhs: number = tri[rowOff + 3 + m]!;
        for (let a: number = 0; a < m; a++)
          rhs -= tri[rowOff + 3 + a]! * cameras[activeCols[a]!]!;
        if (axis < 2) rhs -= tri[rowOff + 2]! * p2;
        if (axis < 1) rhs -= tri[rowOff + 1]! * p1;
        const val: number = rhs / tri[rowOff + axis]!;
        if (axis === 2) p2 = val;
        else if (axis === 1) p1 = val;
        else p0 = val;
        length = hypotFast(length, val);
      }
      const pScales: Float64Array = pointScales[bIdx]!;
      const s0: number = p0 / pScales[0]!;
      const s1: number = p1 / pScales[1]!;
      const s2: number = p2 / pScales[2]!;
      pointSteps[bIdx] = [s0, s1, s2];

      const block: IRecoveryMapSparseBlock = blocks[bIdx]!;
      const pRows: Float64Array = block.pointRows;
      const camVals: Float64Array = block.cameraValues;
      for (let o: number = 0; o < block.observationCount; o++) {
        const r0: number = o * 2;
        const r1: number = r0 + 1;
        const pOff0: number = r0 * 3;
        const pOff1: number = r1 * 3;
        let ch0: number =
          pRows[pOff0]! * s0 + pRows[pOff0 + 1]! * s1 + pRows[pOff0 + 2]! * s2;
        let ch1: number =
          pRows[pOff1]! * s0 + pRows[pOff1 + 1]! * s1 + pRows[pOff1 + 2]! * s2;
        const camSize: number = block.cameraSizes[o]!;
        if (camSize > 0) {
          const camOffset: number = block.cameraOffsets[o]!;
          const valStart: number = block.cameraValueStarts[o]!;
          for (let c: number = 0; c < camSize; c++) {
            const stepC: number = cameraStep[camOffset + c]!;
            ch0 += camVals[valStart + c]! * stepC;
            ch1 += camVals[valStart + camSize + c]! * stepC;
          }
        }
        predicted += ch0 * (block.right[r0]! - ch0 / 2);
        predicted += ch1 * (block.right[r1]! - ch1 / 2);
      }
    }

    return {
      length,
      predicted,
      step: {
        cameraStep,
        pointSteps,
        cameraDesignRatio,
        minimumPointDesignRatio,
        gradient,
      },
    };
  }

  return {
    gradient,
    cameraDesignRatio,
    minimumPointDesignRatio,
    solve,
  };
}

/** Overflow-safe Euclidean norm of two scalars using exact IEEE-754 Math.sqrt. */
function hypotFast(a: number, b: number): number {
  const aa: number = Math.abs(a);
  const bb: number = Math.abs(b);
  if (aa >= bb) {
    if (aa === 0) return 0;
    const r: number = bb / aa;
    return aa * Math.sqrt(1 + r * r);
  }
  const r: number = aa / bb;
  return bb * Math.sqrt(1 + r * r);
}

/** Lower-triangular Cholesky factor `L` into `lower` with `L L^T = A`, returning `minDiag / maxDiag` or `null`. */
function choleskyLowerInto(
  matrix: Float64Array,
  lower: Float64Array,
  n: number,
): number | null {
  let minDiag: number = Infinity;
  let maxDiag: number = 0;
  for (let i: number = 0; i < n; i++) {
    const iOff: number = i * n;
    for (let j: number = 0; j <= i; j++) {
      const jOff: number = j * n;
      let sum: number = matrix[iOff + j]!;
      for (let k: number = 0; k < j; k++)
        sum -= lower[iOff + k]! * lower[jOff + k]!;
      if (i === j) {
        // Detect overflow of Cholesky diagonal accumulation before sqrt.
        if (sum > 0 && sum !== Infinity) {
          const diag: number = Math.sqrt(sum);
          lower[iOff + i] = diag;
          if (diag < minDiag) minDiag = diag;
          if (diag > maxDiag) maxDiag = diag;
        } else {
          return null;
        }
      } else {
        lower[iOff + j] = sum / lower[jOff + j]!;
      }
    }
  }
  return maxDiag > 0 ? minDiag / maxDiag : null;
}

/** Lower-triangular Cholesky factor `L` with `L L^T = A`, or `null` if non-SPD. */
function choleskyLower(
  matrix: Float64Array,
  n: number,
): { readonly lower: Float64Array; readonly ratio: number } | null {
  const lower: Float64Array = new Float64Array(n * n);
  const ratio: number | null = choleskyLowerInto(matrix, lower, n);
  return ratio !== null ? { lower, ratio } : null;
}

/** Solve `L L^T x = b` by forward and backward substitution using scratch `y`. */
function solveCholesky(
  lower: Float64Array,
  rhs: Float64Array,
  y: Float64Array,
  n: number,
): number[] {
  for (let i: number = 0; i < n; i++) {
    const iOff: number = i * n;
    let sum: number = rhs[i]!;
    for (let k: number = 0; k < i; k++) sum -= lower[iOff + k]! * y[k]!;
    y[i] = sum / lower[iOff + i]!;
  }
  const x: number[] = new Array<number>(n);
  for (let i: number = n - 1; i >= 0; i--) {
    let sum: number = y[i]!;
    for (let k: number = i + 1; k < n; k++) sum -= lower[k * n + i]! * x[k]!;
    x[i] = sum / lower[i * n + i]!;
  }
  return x;
}
