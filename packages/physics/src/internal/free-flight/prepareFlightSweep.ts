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
  { body, links, ball }: IFlightCase,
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
  const centred: boolean = body.firm && dx === 0 && dy === 0 && dz === 0;
  // A centred sphere is rotationally invariant: spin moves no boundary point.
  const spinReach: number = ball !== null && centred ? 0 : reach;
  const speed = (state: Float64Array): number =>
    spinReach === 0
      ? upperHypot3(state[7], state[8], state[9])
      : upperSum(
          upperHypot3(state[7], state[8], state[9]),
          upperProduct(spinReach, upperHypot3(state[10], state[11], state[12])),
        );
  let first: Float64Array | undefined;
  let root: Float64Array;
  let pace: number;
  // Candidate solids meet at the same seconds, such as the end and the knots.
  // The path does not depend on the solid, so it is read once at each.
  type Kept = { readonly state: Float64Array; readonly root: Float64Array };
  const sides = { left: new Map<number, Kept>(), right: new Map<number, Kept>() };
  const later = new Float64Array(15);
  return {
    reach,
    centred,
    /** Fill `state` with the path at a second and give the root there, which is not to be written. */
    read: (second: number, side: "left" | "right", state: Float64Array): Float64Array => {
      let kept: Kept | undefined = sides[side].get(second);
      if (!kept) {
        way.read(second, state, side);
        kept = {
          state: state.slice(),
          root: writeRootInto(body, second, state, 1, later, new Float64Array(9), new Float64Array(STATE)),
        };
        sides[side].set(second, kept);
      }
      state.set(kept.state);
      return kept.root;
    },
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
            way.extraSpeed?.(spinReach) ?? 0,
          ),
          1 + SPARE,
        );
      }
      state.set(first);
      return { root, pace };
    },
  };
}
