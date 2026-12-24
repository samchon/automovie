import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { readWays } from "./readWays";
import { writeRoot } from "./writeRoot";

/** Read the state of the root at a second of movements of the centre of mass. */
export function readFlyingRoot(
  body: IFlightBody,
  ways: readonly IFlightWay[],
  second: number,
): Float64Array {
  const state: Float64Array = new Float64Array(STATE);
  readWays(ways, second, state);
  return writeRoot(body, second, state, 1);
}
