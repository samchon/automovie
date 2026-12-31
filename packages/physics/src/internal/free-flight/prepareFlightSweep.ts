import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { writeRootInto } from "./writeRootInto";

/** Share one arc's extent and endpoint readings among its candidate solids. */
export function prepareFlightSweep(
  { body, links }: IFlightCase,
  way: IFlightWay,
  from: number,
  to: number,
) {
  const shape = new Float64Array(15);
  body.read(from, shape);
  const [x, y, z, radius] = links!.balls;
  const dx = x >= shape[0] ? upperSum(x, -shape[0]) : upperSum(shape[0], -x);
  const dy = y >= shape[1] ? upperSum(y, -shape[1]) : upperSum(shape[1], -y);
  const dz = z >= shape[2] ? upperSum(z, -shape[2]) : upperSum(shape[2], -z);
  const drift = body.firm ? 0 : body.boundCentre?.(from, to).speed ?? Infinity;
  const reach = upperSum(upperSum(radius, upperHypot3(dx, dy, dz)), upperProduct(drift, upperSum(to, -from)));
  const speed = (state: Float64Array): number =>
    upperSum(
      upperHypot3(state[7], state[8], state[9]),
      upperProduct(reach, upperHypot3(state[10], state[11], state[12])),
    );
  let first: Float64Array | undefined;
  let root: Float64Array;
  let pace: number;
  return {
    reach,
    centred: body.firm && dx === 0 && dy === 0 && dz === 0,
    begin: (state: Float64Array): { readonly root: Float64Array; readonly pace: number } => {
      if (!first) {
        way.read(to, state);
        first = new Float64Array(STATE);
        way.read(from, first);
        root = writeRootInto(body, from, first, 1, shape, new Float64Array(9), new Float64Array(STATE), false);
        // The norm of an affine velocity is convex. Shifted and precessing arcs
        // supply an extra bound for motion not visible in the endpoint speeds.
        // The endpoint speeds and that extra bound are themselves rounded to nearest.
        pace = upperProduct(
          upperSum(
            upperSum(drift, Math.max(speed(first), speed(state))),
            way.extraSpeed?.(reach) ?? 0,
          ),
          1 + SPARE,
        );
      }
      state.set(first);
      return { root, pace };
    },
  };
}
