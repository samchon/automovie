import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { PrecisionStrokePoint } from "./PrecisionStrokePoint";

/**
 * Prepare a reader of the greatest observed stroke speed.
 *
 * Compare consecutive observations of each point on the same time grid.
 */
export function preparePrecisionStrokeSpeed(
  duration: number,
): (points: (t: number) => readonly PrecisionStrokePoint[]) => number {
  const count: number = Math.ceil(duration / STEP);
  const times: number[] = [];
  for (let i: number = 0; i <= count; i++)
    times.push(Math.min(duration, i * STEP));
  return (points: (t: number) => readonly PrecisionStrokePoint[]): number => {
    let fastest: number = 0;
    let last: readonly PrecisionStrokePoint[] = [];
    let before: number = 0;
    for (const time of times) {
      const current: readonly PrecisionStrokePoint[] = points(time);
      if (time > before)
        for (let j: number = 0; j < current.length; ++j) {
          const point: PrecisionStrokePoint = current[j];
          const previous: PrecisionStrokePoint = last[j];
          if (point !== undefined && previous !== undefined)
            fastest = Math.max(
              fastest,
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(point, previous),
              ) /
                (time - before),
            );
        }
      last = current;
      before = time;
    }
    return fastest;
  };
}

/**
 * The step a stroke's hand path is read at, seconds: 240 Hz, ten samples per
 * film frame.
 */
const STEP: number = 1 / 240;
