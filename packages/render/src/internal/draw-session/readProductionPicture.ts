import type { IAutoMovieProductionReader } from "@automovie/interface";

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
