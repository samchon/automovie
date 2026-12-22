import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparisonProps,
} from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";

/**
 * The exact sample clock of a row: its second, whether it falls on a native
 * frame, and, when matching by `cell`, the native frame index too.
 */
export function captureClockAddress(
  row: Pick<IAutoMovieCaptureCellRecord, "time">,
  match: IAutoMovieCaptureComparisonProps["match"],
): ITupleMap.Key {
  const { seconds, frame } = row.time;
  return [
    seconds,
    frame === null ? "continuous" : "native",
    match === "cell" ? frame : null,
  ];
}
