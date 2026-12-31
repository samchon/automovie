import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { writeRoot } from "./writeRoot";

/** Share the endpoints of one step across limits. Keep only the last interior trial. */
export function prepareLimitRoot(body: IFlightBody, way: IFlightWay, from: number, to: number) {
  const state = new Float64Array(STATE);
  let first: Float64Array | undefined;
  let last: Float64Array | undefined;
  let recent: Float64Array | undefined;
  let at: number | undefined;
  const read = (second: number): Float64Array => {
    way.read(second, state);
    return writeRoot(body, second, state, 1);
  };
  return (second: number): Float64Array => {
    if (second === from) {
      first ??= read(second);
      return first;
    }
    if (second === to) {
      last ??= read(second);
      return last;
    }
    if (recent && at === second) return recent;
    at = second;
    recent = read(second);
    return recent;
  };
}
