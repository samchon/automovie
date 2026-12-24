import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";

/**
 * Read how far a flight rises above its begin.
 *
 * In each of its parts the pull is constant, so the highest place lies at an end or where the speed
 * against the weight is 0.
 *
 * @param up Unit direction against the weight.
 */
export function readTop(
  ways: readonly IFlightWay[],
  up: IAutoMovieVector3,
): number {
  const state: Float64Array = new Float64Array(STATE);
  const read = (
    way: IFlightWay,
    second: number,
  ): readonly [number, number] => {
    way.read(second, state);
    return [
      state[0] * up.x + state[1] * up.y + state[2] * up.z,
      state[7] * up.x + state[8] * up.y + state[9] * up.z,
    ];
  };
  const [begin] = read(ways[0], ways[0].start);
  return ways.reduce((top, way) => {
    const [, leaves] = read(way, way.start);
    const [place, arrives] = read(way, way.end);
    const turn: number | null = leaves > 0 && arrives < 0
      ? way.start + ((way.end - way.start) * leaves) / (leaves - arrives)
      : null;
    return Math.max(
      top,
      place - begin,
      turn === null ? 0 : read(way, turn)[0] - begin,
    );
  }, 0);
}
