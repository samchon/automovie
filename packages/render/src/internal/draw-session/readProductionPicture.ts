import type {
  IAutoMovieFilmLayer,
  IAutoMoviePlaybackLayer,
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

/** Read the closing limit explicitly. A gap has no layer or source clock. */
export function readProductionPicture(
  production: IAutoMovieProductionReader,
  seconds: number,
): IAutoMovieProductionReader.IFrame {
  const frame: ReturnType<IAutoMovieProductionReader["read"]> =
    seconds === production.duration
      ? production.present(seconds, "left")
      : production.read(seconds);
  if (!frame.success)
    throw new RangeError(frame.errors.map((finding) => finding.reason).join(" "), {
      cause: frame.errors,
    });
  return frame.value;
}

/** Match the retained occurrence, including repeated shots and intervening gaps. */
export function drawLayer(
  production: IAutoMovieProductionReader,
  layer: IAutoMovieFilmLayer,
  live: string | null,
  weight: number,
): IAutoMoviePlaybackLayer {
  const entry: number = production.layout.entries.findIndex(
    (item: IAutoMovieSequenceDisplay.IEntry): boolean => item.entryId === layer.entryId,
  );
  if (entry < 0) throw new Error("Unknown production entry " + layer.entryId);
  return {
    entry, shot: layer.view.shotId, time: layer.view.shotSecond,
    weight, live: layer.entryId === live,
  };
}

/** Read the active shot from the same immutable edit as the draw. */
export function liveLayer(
  production: IAutoMovieProductionReader,
  seconds: number,
): IAutoMovieFilmLayer | null {
  const { picture, live }: IAutoMovieProductionReader.IFrame = readProductionPicture(production, seconds);
  if (picture.type === "gap") return null;
  if (picture.type === "play") return picture;
  return picture.incoming.entryId === live ? picture.incoming : picture.outgoing;
}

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
