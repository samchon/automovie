import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/**
 * Admit a display gate before mutating or reporting a Three camera.
 *
 * `past` tells that the window reached past the gate and was cut to it.
 */
export function resolveSceneCrop(
  crop?: IAutoMovieDeliveryCrop,
): IAutoMovieCompilerFilm.ICrop & { readonly past: string | null } {
  const result: ReturnType<IAutoMovieCompilerFilm["crop"]> = statelessFilm().crop(
    crop,
  );
  if (!result.success)
    throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
      cause: result.errors,
    });
  return {
    ...result.value,
    past: result.warnings?.map((finding) => finding.reason).join(" ") ?? null,
  };
}
