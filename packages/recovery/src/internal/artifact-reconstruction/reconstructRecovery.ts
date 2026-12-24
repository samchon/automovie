import type {
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryTensorFamiliesInput,
} from "@automovie/interface";

import { reconstructRecoveryWalls } from "./reconstructRecoveryWalls";

/**
 * Generate saved ordinary tensor families and retained curve-only event or
 * contour domains. Delegated groups have one tensor owner and are not also tiled
 * by the contour operator. Shared analytic end-curve coefficients are admitted
 * before engine dispatch; their polygonal conformity and transverse continuity
 * remain independently unqualified. The contour engine shares each retained
 * generating boundary across incident slabs. Heights with two sections are
 * joined in their plane between the walls of both. Unmet fitting tolerances and
 * strip-quality failures remain visible and unqualified. An actual missing
 * incidence or unrepresentable primitive remains a local gap rather than a
 * quality warning. A missing or misplaced quality report becomes a diagnostic
 * of its height and leaves the geometry as it is. Optional work observation
 * changes timing records only; saved generating inputs are immutable.
 *
 * It builds no surface through open curves, so their joints stay unresolved.
 */
export function reconstructRecovery(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
  options: IAutoMovieReconstructRecovery.IOptions = {},
): IAutoMovieRecoveryReconstruction {
  return reconstructRecoveryWalls(bundle, options, []).reconstruction;
}
