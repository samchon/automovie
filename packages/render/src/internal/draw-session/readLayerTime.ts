import type { IAutoMovieProductionReader, IAutoMovieSequenceDisplay } from "@automovie/interface";

/** Hold a shutter sample at the compiler-selected active handle limit. */
export function readLayerTime(
  production: IAutoMovieProductionReader,
  index: number,
  seconds: number,
): number {
  const entry: IAutoMovieSequenceDisplay.IEntry | undefined = production.layout.entries[index];
  if (entry?.type !== "play") throw new Error("No shot at sequence entry " + index);
  const result: ReturnType<IAutoMovieProductionReader["layer"]> =
    production.layer(entry.entryId, seconds);
  if (!result.success)
    throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
      cause: result.errors,
    });
  return result.value.view.shotSecond;
}
