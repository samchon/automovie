import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

export function captureFindingGridInterval(
  anchor: IAutoMovieInspectionDiagnostics.ITime,
  first: number,
  last: number,
): IAutoMovieInspectionDiagnostics.IInterval {
  const from: number = (first / anchor.outputFrame!) * anchor.filmTime;
  const to: number = (last / anchor.outputFrame!) * anchor.filmTime;
  return {
    start: from - 2 * Number.EPSILON * from,
    end: to + 2 * Number.EPSILON * to,
  };
}
