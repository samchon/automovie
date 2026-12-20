import type { IAutoMovieProductionReader } from "@automovie/interface";

/** Hold a shutter sample at the compiler-selected active handle limit. */
export function readLayerTime(
  production: IAutoMovieProductionReader,
  entryId: string,
  seconds: number,
): number {
  const result: ReturnType<IAutoMovieProductionReader["layerTime"]> =
    production.layerTime(entryId, seconds);
  if (!result.success)
    throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
      cause: result.errors,
    });
  return result.value;
}
