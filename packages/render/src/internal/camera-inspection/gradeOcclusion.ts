import type {
  IAutoMovieCameraInspection,
  IAutoMovieCompilerFilm,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/** Combine the observed framing with the film policy for measured visibility. */
export function gradeOcclusion(
  inspection: IAutoMovieCameraInspection,
): IAutoMovieCameraInspection.IResult {
  const result: ReturnType<IAutoMovieCompilerFilm["occlusion"]> =
    statelessFilm().occlusion(inspection);
  if (!result.success)
    throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
      cause: result.errors,
    });
  return { framing: inspection.framing, occlusion: result.value };
}
