import type { IAutoMovieProductionReader } from "@automovie/interface";

/** Read the closing limit explicitly. A gap has no layer or source clock. */
export function readProductionPicture(
  production: IAutoMovieProductionReader,
  seconds: number,
): IAutoMovieProductionReader.IFrame<IAutoMovieProductionReader.IClock> {
  const frame: ReturnType<IAutoMovieProductionReader["plan"]> =
    production.plan(
      seconds,
      seconds === production.duration ? "left" : undefined,
    );
  if (!frame.success)
    throw new RangeError(frame.errors.map((finding) => finding.reason).join(" "), {
      cause: frame.errors,
    });
  return frame.value;
}
