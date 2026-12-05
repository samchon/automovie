import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";

/**
 * A width-3 curve's value at a second, its end values held outside its keys.
 */
export function prepareReadPreparedVector(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => IAutoMovieVector3 {
  const find: (t: number) => number = prepareFindPreparedSegment(curve);
  const x: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  const y: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 1);
  const z: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 2);
  return (t: number): IAutoMovieVector3 => {
    const segment: number = find(t);
    return { x: x(segment, t), y: y(segment, t), z: z(segment, t) };
  };
}
