import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
} from "../contracts";

import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoverySettingRule } from "../operation-settings/IRecoverySettingRule";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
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

/** The loss is measured on squares, so the square of its scale stays among the numbers too. */
const LOSS: IRecoverySettingRule = {
  least: AutoMovieGeometryMath.pow(2, -537),
  below: AutoMovieGeometryMath.pow(2, 512),
  assumed: 1,
};

/** Board consensus confidence includes both endpoints, unlike the open map and seed interval. */
const CONFIDENCE: IRecoverySettingRule = {
  least: 0,
  most: 1,
  assumed: 0.99,
};

/**
 * Fit one shared lens from a compact, independently split board sequence.
 *
 * Capture keys and corner correspondence must come from the local importer.
 * Each validation pose is fit only from its anchors with the lens frozen.
 * Never discard held-out errors. A passing result covers only the measured
 * corners and carries no Human scale or full-frame accuracy claim.
 *
 * An unusable corner or board is named and left out, and a setting without a
 * meaning is named and assumed. A lens that misses the
 * tolerance, or that no validation capture checks, comes back with that
 * finding.
 *
 * @param boards Training and validation observations in the same capture mode.
 * @param width Native width in pixels.
 * @param height Native height in pixels.
 * @param policy Support, conditioning and independent reprojection limits.
 * @param budget Bounds observations, homography proposals per view,
 *   iterations per fit, dense entries and SVD sweeps.
 * @returns A forward calibration, or null where the boards determine no lens.
 */
export function calibrateRecoveryPhotoBoards(
  boards: readonly IRecoveryPhotoBoard[],
  width: number,
  height: number,
  asked: IRecoveryPhotoCalibrationPolicy,
  allowed: IRecoveryPhotoBoardBudget,
): IAutoMovieResult<IRecoveryPhotoCalibration, IAutoMovieRecoveryError, IRecoveryPhotoCalibration | null> {
  const errors: IAutoMovieRecoveryError[] = [];
  function tell(path: string, reason: string): void {
    errors.push(recoveryFinding(path, "refused", reason));
  }
  function refuse(
    path: string,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError> {
    tell(path, reason);
    return { success: false, value: null, errors };
  }
  /** The result of a step, or null with its stop among the findings. */
  function attempt<T>(path: string, run: () => T): T | null {
    try {
      return run();
    } catch (error) {
      const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
        error,
      );
      if (refusal === null) throw error;
      errors.push(...undecidedRecoveryFinding(
        path,
        { termination: refusal.termination },
        "The board photos determine the lens and every board pose.",
        refusal.message,
        "Photograph more boards at different tilts, or raise the work limit that stopped the solve.",
      ).errors);
      return null;
    }
  }
  if (
    ![width, height].every((v: number): boolean => Number.isSafeInteger(v) && v > 0)
  )
    return refuse("$input", "Calibration needs positive safe integer dimensions.");
  const budget: IRecoveryPhotoBoardBudget = settleRecoverySettings(
    allowed,
    "$input.budget",
    [
      "maxObservations",
      "maxResectionTrials",
      "maxRefinementIterations",
      "maxSingularSweeps",
    ],
    errors,
  );
  const policy: IRecoveryPhotoCalibrationPolicy = settleRecoverySettings(
    asked,
    "$input.policy",
    [
      "supportPx",
      "minimumSupport",
      "samplingConfidence",
      "lossPx",
      "tolerancePx",
      "minimumRatio",
      "maximumNullRatio",
      "gradientPx",
      "seed",
    ],
    errors,
    { lossPx: LOSS, samplingConfidence: CONFIDENCE },
  );
  const model: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel(
    policy.model,
  );
  const unknowns: ReturnType<typeof listRecoveryPhotoLensColumns> = listRecoveryPhotoLensColumns(
    policy,
    model,
  );
  if (unknowns === null)
    return refuse("$input.policy.held", "Hold only skew, cx, cy or a coefficient of the lens model.");
  const { names, columns } = unknowns;
  // A view gives two equations of the five that fix a calibration matrix.
  const matrixUnknowns: number = columns.filter(
    ([parameter]: readonly number[]): boolean => parameter! < 5,
  ).length;
  const needed: number = Math.ceil(matrixUnknowns / 2);
  let observations: number = 0;
  const usable: IUsable[] = [];
  const captures: Set<string> = new Set<string>();
  for (const [index, board] of boards.entries()) {
    const path: string = `$input.boards[${index}]`;
    observations += board.anchors.length + (board.heldOut?.length ?? 0);
    if (observations > budget.maxObservations) {
      errors.push(...refuseRecoveryCameraBudget(
        "$input.budget.maxObservations", observations, budget.maxObservations, "Too many board corners.",
      ).errors);
      return { success: false, value: null, errors };
    }
    if (board.capture.length === 0 || captures.has(board.capture)) {
      tell(path, "Every board requires a distinct capture.");
      continue;
    }
    captures.add(board.capture);
    const sites: Set<string> = new Set<string>();
    function admit({ site, pixel }: IRecoveryPhotoCorner): boolean {
      const key: string = site.join(",");
      const again: boolean = sites.has(key);
      sites.add(key);
      const inside: boolean = pixel[0] >= -0.5 &&
        pixel[0] < width - 0.5 &&
        pixel[1] >= -0.5 &&
        pixel[1] < height - 0.5;
      if (again) tell(path, "A corner appears twice within the capture.");
      else if (!inside) tell(path, "Board pixels must lie inside the image.");
      return !again && inside;
    }
    const anchors: number[] = [];
    for (const [k, corner] of board.anchors.entries())
      if (admit(corner)) anchors.push(k);
    const heldOut: IRecoveryPhotoCorner[] | null = board.heldOut?.filter(admit) ??
      null;
    if (anchors.length < 4 || heldOut?.length === 0) {
      tell(
        path,
        "Each view needs four anchors and each validation split needs unused corners.",
      );
      continue;
    }
    usable.push({
      index,
      anchors,
      heldOut,
      board: {
        ...board,
        anchors: anchors.map((k: number) => board.anchors[k]!),
        heldOut,
      },
    });
  }
  const training: IUsable[] = usable.filter(
    ({ heldOut }: IUsable): boolean => heldOut === null,
  );
  const many: string = `Supply at least ${needed} training orientations.`;
  if (training.length < needed) return refuse("$input.boards", many);
  if (training.length === usable.length)
    tell("$input.boards", "No held-out capture checks the lens. Supply one.");
  const bent: IRecoveryPhotoLens | null | undefined = model.straight
    ? undefined
    : attempt("$input.boards", (): IRecoveryPhotoLens =>
        seedRecoveryPhotoFocal(
          training.map(({ board }: IUsable): IRecoveryPhotoBoard => board),
          width,
          height,
          model,
          policy,
          budget,
        ),
      );
  if (bent === null) return { success: false, value: null, errors };
  const anchorsByView: Map<number, readonly number[]> = new Map();
  const fits: Map<number, IRecoveryPhotoBoardFit> = new Map();
  for (const { index, board, anchors } of usable) {
    anchorsByView.set(index, anchors);
    const fit: IRecoveryPhotoBoardFit | null = attempt(
      `$input.boards[${index}]`,
      (): IRecoveryPhotoBoardFit =>
        fitRecoveryPhotoBoard(board.anchors, index, policy, budget, bent),
    );
    if (fit === null) continue;
    fits.set(index, fit);
    if (fit.exhausted) {
      const { draws, usable, required } = fit.exhausted;
      errors.push(...undecidedRecoveryFinding(
        `$input.boards[${index}]`,
        { termination: "exhausted" },
        "Enough samples for the requested four-corner sampling confidence.",
        `Of ${draws} random draws, ${usable} fixed a homography. The stopping count is ${required}.`,
        "Increase the trial limit or revise the confidence target.",
      ).errors);
    }
  }
  const views: IRecoveryPhotoBoardFit[] = training.flatMap(
    ({ index }: IUsable): IRecoveryPhotoBoardFit[] => {
      const fit: IRecoveryPhotoBoardFit | undefined = fits.get(index);
      return fit === undefined ? [] : [fit];
    },
  );
  if (views.length < needed) return refuse("$input.boards", many);
  const found: ReturnType<typeof refineRecoveryPhotoBoards> | null = attempt("$input.boards", () => {
    const lens: IRecoveryPhotoLens = bent ?? seedRecoveryPhotoLens(views, width, height, policy, budget.maxSingularSweeps);
    return refineRecoveryPhotoBoards(
      {
        lens,
        poses: views.map((
          view: IRecoveryPhotoBoardFit,
        ): IAutoMovieRecoveryMapPose =>
          seedRecoveryBoardPose(view, lens, budget.maxSingularSweeps)),
      },
      views,
      columns,
      policy,
      budget,
      "$input.boards",
    );
  });
  if (found !== null && !found.success) errors.push(...found.errors);
  const fitted: IRecoveryPhotoBoardSolution | null = found?.value ?? null;
  if (fitted === null) return { success: false, value: null, errors };
  let anchorErrorPx: number = fitted.maximumErrorPx;
  let heldOutErrorPx: number | null = null;
  let radius: number = fitted.radius;
  for (const { index, heldOut } of usable) {
    const fit: IRecoveryPhotoBoardFit | undefined = fits.get(index);
    if (heldOut === null || fit === undefined) continue;
    const path: string = `$input.boards[${index}]`;
    const checked: ReturnType<typeof refineRecoveryPhotoBoards> | null = attempt(
      path,
      () =>
        refineRecoveryPhotoBoards(
          {
            lens: fitted.lens,
            poses: [
              seedRecoveryBoardPose(
                fit,
                bent ?? fitted.lens,
                budget.maxSingularSweeps,
              ),
            ],
          },
          [fit],
          [],
          policy,
          budget,
          path,
        ),
    );
    if (checked !== null && !checked.success) errors.push(...checked.errors);
    const validation: IRecoveryPhotoBoardSolution | null = checked?.value ??
      null;
    if (validation === null) {
      fits.delete(index);
      continue;
    }
    anchorErrorPx = Math.max(anchorErrorPx, validation.maximumErrorPx);
    radius = Math.max(radius, validation.radius);
    let worst: number = 0;
    for (const corner of heldOut) {
      // Keep the caller's iterator outside the numerical refusal boundary.
      const point: AutoMovieVector3Tuple = [...corner.site, 0];
      let camera: AutoMovieVector3Tuple;
      try {
        camera = transformRecoveryMapPoint(validation.poses[0]!, point).camera;
      } catch (error) {
        if (readRecoverySolverRefusal(error)?.termination !== "nonfinite") throw error;
        tell(path, "A validation corner is unrepresentable.");
        continue;
      }
      const [x, y, z] = camera;
      // Detects overflow of this operation's own camera transform.
      if (z <= 0 || z === Infinity) {
        tell(path, "A validation corner has invalid depth.");
        continue;
      }
      const u: number = x / z;
      const v: number = y / z;
      const ray = AutoMovieGeometryMath.hypot(u, v);
      // Reject overflow from translation, division or the ray norm.
      if (ray === Infinity) {
        tell(path, "A validation corner is unrepresentable.");
        continue;
      }
      const [px, py] = sampleRecoveryPhotoLens(u, v, fitted.lens).pixel;
      const error: number = AutoMovieGeometryMath.hypot(
        px - corner.pixel[0],
        py - corner.pixel[1],
      );
      // Detects overflow of this operation's own reprojection distance.
      if (error >= 0 && error < Infinity) {
        radius = Math.max(radius, ray);
        worst = Math.max(worst, error);
        heldOutErrorPx = Math.max(heldOutErrorPx ?? 0, error);
      } else tell(path, "A validation corner is unrepresentable.");
    }
    if (worst > policy.tolerancePx)
      tell(path, `Held-out reprojection of ${worst} px exceeds the tolerance of ${policy.tolerancePx} px.`);
  }
  if (!isRecoveryPhotoLensRegular(fitted.lens, radius))
    tell("$input.boards", "Lens regularity is undecided on the observed disk.");
  const { matrix, distortion } = fitted.lens;
  const values: readonly number[] = [
    matrix[0]!,
    matrix[4]!,
    matrix[1]!,
    matrix[2]!,
    matrix[5]!,
    ...(distortion ?? []),
  ];
  const value: IRecoveryPhotoCalibration = {
    lens: fitted.lens,
    designRatio: fitted.designRatio,
    parameters: names.map((
      name: string,
      k: number,
    ): IRecoveryPhotoCalibration.IParameter => {
      const column: number = columns.findIndex((
        group: readonly number[],
      ): boolean => group.includes(k));
      // The focal lengths are fitted by their logarithm.
      const deviation: number | null = column < 0 || fitted.deviations === null
        ? null
        : fitted.deviations[column]! * (k < 2 ? values[k]! : 1);
      return { name, value: values[k]!, deviation, determined: deviation !== null && Math.abs(values[k]!) > deviation };
    }),
    radius,
    anchorErrorPx,
    heldOutErrorPx,
    rejected: boards.map((
      board: IRecoveryPhotoBoard,
      index: number,
    ): number[] => {
      const fit: IRecoveryPhotoBoardFit | undefined = fits.get(index);
      const anchors: readonly number[] = anchorsByView.get(index) ?? [];
      const rejected: Set<number> = new Set(fit?.rejected);
      const used: Set<number> = new Set(fit === undefined
        ? []
        : anchors.filter((_: number, k: number): boolean => !rejected.has(k)));
      return [...board.anchors.keys()].filter((k: number): boolean => !used.has(k));
    }),
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** One board without its unusable corners. */
interface IUsable {
  readonly index: number;
  /** Place of each kept anchor among the supplied ones. */
  readonly anchors: readonly number[];
  readonly heldOut: IRecoveryPhotoCorner[] | null;
  readonly board: IRecoveryPhotoBoard;
}
