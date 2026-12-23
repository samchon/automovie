import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
  IAutoMovieResult,
} from "@automovie/interface";

import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoveryPhotoBoard } from "./IRecoveryPhotoBoard";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoBoardSolution } from "./IRecoveryPhotoBoardSolution";
import type { IRecoveryPhotoCalibration } from "./IRecoveryPhotoCalibration";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import { fitRecoveryPhotoBoard } from "./fitRecoveryPhotoBoard";
import { isRecoveryPhotoLensRegular } from "./isRecoveryPhotoLensRegular";
import { listRecoveryPhotoLensColumns } from "./listRecoveryPhotoLensColumns";
import { refineRecoveryPhotoBoards } from "./refineRecoveryPhotoBoards";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";
import { seedRecoveryBoardPose } from "./seedRecoveryBoardPose";
import { seedRecoveryPhotoFocal } from "./seedRecoveryPhotoFocal";
import { seedRecoveryPhotoLens } from "./seedRecoveryPhotoLens";

/**
 * Fit one shared lens from a compact, independently split board sequence.
 *
 * Capture keys and corner correspondence must come from the local importer.
 * Each validation pose is fit only from its anchors with the lens frozen.
 * Never discard held-out errors. A passing result covers only the measured
 * corners and carries no Human scale or full-frame accuracy claim.
 *
 * @param boards Training and validation observations in the same capture mode.
 * @param width Native width in pixels.
 * @param height Native height in pixels.
 * @param policy Support, conditioning and independent reprojection limits.
 * @param budget Bounds observations, homography proposals per view,
 *   iterations per fit, dense entries and SVD sweeps.
 * @returns A forward calibration or a refusal without a partial lens.
 */
export function calibrateRecoveryPhotoBoards(
  boards: readonly IRecoveryPhotoBoard[],
  width: number,
  height: number,
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
): IAutoMovieResult<IRecoveryPhotoCalibration, IAutoMovieRecoveryError, null> {
  function refuse(
    path: string,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return {
      success: false,
      value: null,
      errors: [recoveryFinding(path, "refused", reason)],
    };
  }
  if (![width, height, budget.maxObservations, budget.maxLinearEntries,
    budget.maxResectionTrials, budget.maxRefinementIterations, budget.maxSingularSweeps]
    .every((v: number): boolean => Number.isSafeInteger(v) && v > 0))
    return refuse("$input.budget", "Calibration needs positive safe integer dimensions and work limits.");
  if (
    policy.supportPx <= 0 ||
    policy.lossPx <= 0 ||
    policy.tolerancePx <= 0 ||
    policy.gradientPx <= 0 ||
    policy.minimumRatio <= 0 ||
    policy.minimumRatio >= 1 ||
    policy.maximumNullRatio < 0 ||
    policy.maximumNullRatio >= 1 ||
    policy.minimumSupport <= 0 ||
    policy.minimumSupport > 1 ||
    !Number.isInteger(policy.seed) || policy.seed < 0 || policy.seed > 0xffffffff ||
    // Detects overflow or underflow of this operation's squared loss scale.
    policy.lossPx * policy.lossPx <= 0 ||
    policy.lossPx * policy.lossPx === Infinity
  )
    return refuse("$input.policy", "Invalid calibration precision, sampling or loss policy.");
  const model: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel(policy.model);
  const unknowns: ReturnType<typeof listRecoveryPhotoLensColumns> = listRecoveryPhotoLensColumns(policy, model);
  if (unknowns === null)
    return refuse("$input.policy.held", "Hold only skew, cx, cy or a coefficient of the lens model.");
  const { names, columns } = unknowns;
  // A view gives two equations of the five that fix a calibration matrix.
  const matrixUnknowns: number = columns.filter(([parameter]: readonly number[]): boolean => parameter! < 5).length;
  const needed: number = Math.ceil(matrixUnknowns / 2);
  let observations: number = 0;
  let trainingCount: number = 0;
  let trainingCorners: number = 0;
  let largest: number = 0;
  const captures: Set<string> = new Set<string>();
  for (const [i, board] of boards.entries()) {
    const path: string = `$input.boards[${i}]`;
    observations += board.anchors.length + (board.heldOut?.length ?? 0);
    if (observations > budget.maxObservations)
      return refuseRecoveryCameraBudget("$input.budget.maxObservations", observations, budget.maxObservations, "Too many board corners.");
    if (board.capture.length === 0 || captures.has(board.capture))
      return refuse(path, "Every board requires a distinct capture.");
    captures.add(board.capture);
    if (board.anchors.length < 4 || board.heldOut?.length === 0)
      return refuse(path, "Each view needs four anchors and each validation split needs unused corners.");
    largest = Math.max(largest, board.anchors.length);
    if (board.heldOut === null) {
      trainingCount++;
      trainingCorners += board.anchors.length;
    }
    const sites: Set<string> = new Set<string>();
    for (const set of [board.anchors, board.heldOut ?? []])
      for (const { site, pixel } of set) {
        const key: string = site.join(",");
        if (sites.has(key))
          return refuse(path, "A corner appears twice within the capture.");
        sites.add(key);
        if (pixel[0] < -0.5 ||
            pixel[0] >= width - 0.5 ||
            pixel[1] < -0.5 ||
            pixel[1] >= height - 0.5)
          return refuse(path, "Board pixels must lie inside the image.");
      }
  }
  if (trainingCount < needed || trainingCount === boards.length)
    return refuse("$input.boards", `Supply at least ${needed} training orientations and one held-out capture.`);
  const unknownCount: number = 6 * trainingCount + columns.length;
  const entries: number = Math.max(
    81,
    18 * largest,
    (2 * largest + 6) * 6,
    (2 * trainingCorners + unknownCount) * unknownCount,
  );
  if (entries > budget.maxLinearEntries)
    return refuseRecoveryCameraBudget("$input.budget.maxLinearEntries", entries, budget.maxLinearEntries, "Board design exceeds dense storage.");
  let path: string = "$input.boards";
  try {
    const bent: IRecoveryPhotoLens | undefined = model.straight
      ? undefined
      : seedRecoveryPhotoFocal(
          boards.filter(({ heldOut }: IRecoveryPhotoBoard): boolean => heldOut === null),
          width,
          height,
          model,
          policy,
          budget,
        );
    const fits: IRecoveryPhotoBoardFit[] = boards.map(
      (board: IRecoveryPhotoBoard, i: number): IRecoveryPhotoBoardFit => {
        path = `$input.boards[${i}]`;
        return fitRecoveryPhotoBoard(board.anchors, i, policy, budget, bent);
      },
    );
    const training: IRecoveryPhotoBoardFit[] = fits.filter(
      (_, i: number): boolean => boards[i]!.heldOut === null,
    );
    path = "$input.boards";
    const lens: IRecoveryPhotoLens = bent ?? seedRecoveryPhotoLens(
      training,
      width,
      height,
      policy,
      budget.maxSingularSweeps,
    );
    function initialize(
      view: IRecoveryPhotoBoardFit,
    ): IAutoMovieRecoveryMapPose {
      return seedRecoveryBoardPose(view, lens, budget.maxSingularSweeps);
    }
    const fittedResult: ReturnType<typeof refineRecoveryPhotoBoards> =
      refineRecoveryPhotoBoards(
        { lens, poses: training.map(initialize) },
        training,
        columns,
        policy,
        budget,
        path,
      );
    if (!fittedResult.success) return fittedResult;
    const fitted: IRecoveryPhotoBoardSolution = fittedResult.value;
    let anchorErrorPx: number = fitted.maximumErrorPx;
    let heldOutErrorPx: number = 0;
    let radius: number = fitted.radius;
    for (const [i, fit] of fits.entries()) {
      const heldOut: readonly IRecoveryPhotoCorner[] | null = boards[i]!.heldOut;
      if (heldOut === null) continue;
      path = `$input.boards[${i}]`;
      const validationResult: ReturnType<typeof refineRecoveryPhotoBoards> =
        refineRecoveryPhotoBoards(
          {
            lens: fitted.lens,
            poses: [
              seedRecoveryBoardPose(fit, bent ?? fitted.lens, budget.maxSingularSweeps),
            ],
          },
          [fit],
          [],
          policy,
          budget,
          path,
        );
      if (!validationResult.success) return validationResult;
      const validation: IRecoveryPhotoBoardSolution = validationResult.value;
      anchorErrorPx = Math.max(anchorErrorPx, validation.maximumErrorPx);
      radius = Math.max(radius, validation.radius);
      for (const corner of heldOut) {
        const [x, y, z] = transformRecoveryMapPoint(validation.poses[0]!, [
          ...corner.site,
          0,
        ]).camera;
        // Detects overflow of this operation's own camera transform.
        if (z <= 0 || z === Infinity)
          return refuse(path, "A validation corner has invalid depth.");
        const u: number = x / z;
        const v: number = y / z;
        const [px, py] = sampleRecoveryPhotoLens(u, v, fitted.lens).pixel;
        const error: number = Math.hypot(
          px - corner.pixel[0],
          py - corner.pixel[1],
        );
        // Detects overflow of this operation's own reprojection distance.
        if (error === Infinity)
          return refuse(path, "A validation corner is unrepresentable.");
        radius = Math.max(radius, Math.hypot(u, v));
        heldOutErrorPx = Math.max(heldOutErrorPx, error);
      }
      if (heldOutErrorPx > policy.tolerancePx)
        return refuse(path, `Held-out reprojection of ${heldOutErrorPx} px exceeds the tolerance of ${policy.tolerancePx} px.`);
    }
    if (!isRecoveryPhotoLensRegular(fitted.lens, radius))
      return refuse("$input.boards", "Lens regularity is undecided on the observed disk.");
    const { matrix, distortion } = fitted.lens;
    const values: readonly number[] = [matrix[0]!, matrix[4]!, matrix[1]!, matrix[2]!, matrix[5]!, ...(distortion ?? [])];
    return {
      success: true,
      value: {
        lens: fitted.lens,
        designRatio: fitted.designRatio,
        parameters: names.map((name: string, k: number): IRecoveryPhotoCalibration.IParameter => {
          const column: number = columns.findIndex((group: readonly number[]): boolean => group.includes(k));
          // The focal lengths are fitted by their logarithm.
          const deviation: number | null = column < 0 || fitted.deviations === null
            ? null
            : fitted.deviations[column]! * (k < 2 ? values[k]! : 1);
          return { name, value: values[k]!, deviation, determined: deviation !== null && Math.abs(values[k]!) > deviation };
        }),
        radius,
        anchorErrorPx,
        heldOutErrorPx,
        rejected: fits.map(
          (fit: IRecoveryPhotoBoardFit): readonly number[] => fit.rejected,
        ),
      },
    };
  } catch (error) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
    if (refusal === null) throw error;
    return undecidedRecoveryFinding(
      path,
      { termination: refusal.termination },
      "The board photos determine the lens and every board pose.",
      refusal.message,
      "Photograph more boards at different tilts, or raise the work limit that stopped the solve.",
    );
  }
}
