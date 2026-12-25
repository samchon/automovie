import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoverySettingRule } from "../operation-settings/IRecoverySettingRule";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { tellRecoverySettings } from "../operation-settings/tellRecoverySettings";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { fitRecoveryPhotoBox } from "./fitRecoveryPhotoBox";

/** Without a meaning the value counts as unknown, which null states. */
const UNKNOWN: IRecoverySettingRule = { above: 0, assumed: null };

/**
 * Screen a physical target increment against competing camera, pose and shape changes.
 *
 * The least-squares residual is the projection off the resolved left
 * singular subspace, as in LAPACK DGELSS (Netlib LAPACK, BSD-3-Clause).
 * https://netlib.org/lapack/double/dgelss.f
 * Unit normalization preserves nuisance spans. The target keeps its
 * physical scale. Numerical rank alone cannot establish a measurement.
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the residual off the
 * resolved subspace
 * @param design Finite, frozen, weighted rows for one target change.
 * @param radii Positive maximum absolute nuisance changes in the local
 *   physical coordinate chart. Use null for an unknown range and positive
 *   infinity for an unbounded range. Both admit any finite change. Omit fixed
 *   coordinates from the design.
 * @param threshold Positive detection threshold in weighted whitened
 *   units, or null without a calibrated precision requirement.
 * @param budget Dense storage, Jacobi sweeps and active faces.
 * @returns A local screen or a work or arithmetic refusal. A positive
 *   result applies only to these linearized rows and nuisance bounds. A range
 *   or threshold that is not positive is read as unknown and a limit without a
 *   meaning is assumed, each with a finding beside the screen.
 * @throws For inconsistent local coordinates.
 */
export function measureRecoveryPhotoSensitivity(
  design: readonly IRecoveryPhotoRow[],
  radii: readonly (number | null)[],
  threshold: number | null,
  budget: IRecoveryPhotoBudget,
): IAutoMovieResult<IRecoveryPhotoSensitivity, IAutoMovieRecoveryError, IRecoveryPhotoSensitivity | null> {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  /** The positive value, or null where it is unknown or has no meaning. */
  function known(value: number | null, path: string, name: string): number | null {
    if (value === null) return null;
    return settleRecoverySettings({ [name]: value }, path, [name], found, { [name]: UNKNOWN })[name] ??
      null;
  }
  return tellRecoverySettings(
    screen(
      design,
      radii.map((radius: number | null, i: number): number | null =>
        known(radius, "$input.radii", String(i))),
      known(threshold, "$input", "threshold"),
      settleRecoverySettings(
        budget,
        "$input.budget",
        ["maxFaceSolves", "maxSweeps", "maxEntries"],
        found,
      ),
    ),
    found,
  );
}

/** Screen under settings that all have a meaning. */
function screen(
  design: readonly IRecoveryPhotoRow[],
  radii: readonly (number | null)[],
  threshold: number | null,
  budget: IRecoveryPhotoBudget,
): IAutoMovieResult<IRecoveryPhotoSensitivity, IAutoMovieRecoveryError, null> {
  const width: number = radii.length;
  let height: number = 0;
  for (const row of design)
    if (row.source === "measurement") {
      if (row.nuisance.length !== width)
        throw new Error("photo-recovery: inconsistent nuisance coordinates");
      height++;
    }
  const required: number = height === 0
    ? width
    : Math.max(height * Math.max(1, width), width * width);
  if (required > budget.maxEntries)
    return refuseRecoveryCameraBudget(
      "$input.budget.maxEntries", required, budget.maxEntries,
      "The sensitivity design or its right singular basis exceeds the entry budget.",
    );
  const rows: IRecoveryPhotoRow[] = design.filter(
    (row: IRecoveryPhotoRow): boolean => row.source === "measurement",
  );
  try {
    return {
      success: true,
      value: fitRecoveryPhotoBox(rows, radii, threshold, budget),
    };
  } catch (error) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
      error,
    );
    if (refusal === null) throw error;
    return undecidedRecoveryFinding(
      "$input.design",
      { termination: refusal.termination },
      "The bounded least-squares problem of the design has a representable solution.",
      refusal.message,
      "Scale the rows of the design, or raise the work limit that stopped the solve.",
    );
  }
}
