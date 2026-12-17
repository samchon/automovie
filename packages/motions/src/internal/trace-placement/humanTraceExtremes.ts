import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTraceTimed } from "../trace-timing/IHumanTraceTimed";
import { prepareHumanTraceScaled } from "./prepareHumanTraceScaled";

/**
 * The path's points at each extreme size a pass can be drawn at, `count`
 * per size, so point `k` is the path's point `k % count`.
 */
export function humanTraceExtremes(
  traced: IHumanTraceTimed,
): IAutoMovieVector3[] {
  return traced.size.extremes.flatMap((s: number): IAutoMovieVector3[] => {
    const scaled: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanTraceScaled(traced.pivot, s);
    return traced.points.map(
      (p: IAutoMovieVector3): IAutoMovieVector3 => scaled(p),
    );
  });
}
