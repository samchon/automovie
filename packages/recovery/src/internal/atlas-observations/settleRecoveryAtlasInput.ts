import type {
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { RECOVERY_METRE_TOLERANCE } from "../operation-settings/RECOVERY_METRE_TOLERANCE";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { settleRecoveryScalarIntervals } from "../profile-fitting/settleRecoveryScalarIntervals";

/**
 * The input of an atlas observation with a meaning in every setting of the fit
 * and of the realization, in its levels and in what is asked of their slabs.
 */
export function settleRecoveryAtlasInput(
  given: IAutoMovieRecoveryAtlasObservationInput,
  found: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryAtlasObservationInput {
  const { levelsMm, order, windowMm }: ReturnType<typeof settleRecoveryScalarIntervals> =
    settleRecoveryScalarIntervals(
      {
        levelsMm: given.levelsMm,
        order: given.intervalOrder,
        windowMm: given.scalarWindowMm,
      },
      {
        levelsMm: "$input.levelsMm",
        order: "$input.intervalOrder",
        windowMm: "$input.scalarWindowMm",
      },
      found,
    );
  const { intervalOrder: _, scalarWindowMm: __, priorityFaces, ...rest } = given;
  const faces: readonly number[] | undefined = priorityFaces?.filter(
    (face: number): boolean => given.triangles[face] !== undefined,
  );
  if (priorityFaces !== undefined && faces!.length < priorityFaces.length)
    found.push(recoveryAdmissionFinding(
      "$input.priorityFaces",
      priorityFaces.filter((face: number): boolean => given.triangles[face] === undefined),
      `Whole numbers from 0 to ${given.triangles.length - 1}.`,
      "These entries name no source face. They are left out.",
      "Name source faces, or read the result with this finding.",
    ));
  return {
    ...settleRecoverySettings(rest, "$input", [
      "toleranceMm",
      "maxSpans",
      "cornerDegrees",
      "maxPatchesPerChart",
      "maxIterations",
      "maxObservationRowsPerChart",
      "maxRefinementsPerChart",
      "maxIntervals",
      "maxCharts",
      "physicalGradientLengthMm",
    ], found),
    levelsMm,
    ...(order === undefined ? {} : { intervalOrder: order }),
    ...(windowMm === undefined ? {} : { scalarWindowMm: windowMm }),
    ...(faces === undefined ? {} : { priorityFaces: faces }),
    tessellation: settleRecoverySettings(
      given.tessellation,
      "$input.tessellation",
      ["toleranceMm", "maxCells", "maxVertices"],
      found,
      RECOVERY_METRE_TOLERANCE,
    ),
  };
}
