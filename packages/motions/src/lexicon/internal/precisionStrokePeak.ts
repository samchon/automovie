import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

export namespace precisionStrokePeak {
  /* A sampled goal point, absent when the stroke writes no goal. */
  export type Point = IAutoMovieVector3 | undefined;

  /*
   * Prepare the sampling of points on the stroke's grid, the same for a single
   * arm and for the two wrist points together.
   * Parameter duration: The stroke's seconds.
   * Returns: The reader of the greatest speed of any point, in metres per
   * second, from the points by time.
   */
  export function prepareSample(
    duration: number,
  ): (points: (t: number) => readonly Point[]) => number {
    const count: number = Math.ceil(duration / STEP);
    const times: number[] = [];
    for (let i: number = 0; i <= count; i++)
      times.push(Math.min(duration, i * STEP));
    return (points: (t: number) => readonly Point[]): number => {
      let fastest: number = 0;
      let last: readonly Point[] = [];
      let before: number = 0;
      for (const time of times) {
        const current: readonly Point[] = points(time);
        if (time > before)
          for (let j: number = 0; j < current.length; ++j) {
            const point: Point = current[j];
            const previous: Point = last[j];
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
}

/*
 * The step a stroke's hand path is read at, seconds: 240 Hz, ten samples per
 * film frame.
 */
const STEP: number = 1 / 240;
