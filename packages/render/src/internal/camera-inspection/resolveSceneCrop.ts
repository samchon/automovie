import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/** Admit a display gate before mutating or reporting a Three camera. */
export function resolveSceneCrop(
  crop?: IAutoMovieDeliveryCrop,
): IAutoMovieCompilerFilm.ICrop {
  const result: ReturnType<IAutoMovieCompilerFilm["crop"]> = statelessFilm().crop(
    crop,
  );
  if (!result.success)
    throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
      cause: result.errors,
    });
  return result.value;
}
