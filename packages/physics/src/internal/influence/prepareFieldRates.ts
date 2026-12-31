import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameReader } from "./IFrameReader";
import type { IPlaceRates } from "./IPlaceRates";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { boundSizeRates } from "./boundSizeRates";
import { boundTurned } from "./boundTurned";
import { boundWay } from "./boundWay";
import { centreRates } from "./centreRates";
import { chainFrameBound } from "./chainFrameBound";
import { multiplyRates } from "./multiplyRates";
import { scaleRates } from "./scaleRates";
import { stillRates } from "./stillRates";

/**
 * Prepare how fast the acceleration of a field can change at places that move.
 *
 * @param readAxes Reads the frame that carries the field.
 * @returns The bound at a place, whose pull falls evenly to 0 within a ball of a radius in metres around the centre, or
 *   `null` where nothing tells how fast the frame goes.
 */
export function prepareFieldRates(
  { size, even, central, in: axes }: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  bodies: readonly Pick<AutoMoviePhysicsInfluencePreparing.IBody, "body">[],
  readAxes: IFrameReader,
): ((time: IRateTime) => (place: IPlaceRates, ball: number) => IRates) | null {
  const bounder: IFrameBounder<IFrameRates> | null = chainFrameBound(axes, bodies, FRAME_RATES);
  if (bounder === null || (even && !bounder.turns)) return null;
  const evenly: number = even ? boundTurned(even) : 0;
  return ({ from, to, seconds, begun, ended, links }) => {
    const { place, turn }: IFrameRates = bounder.read(from, to, links);
    const share: IRates = boundSizeRates(size, from, to);
    const pull: IRates = even ? scaleRates(multiplyRates(share, turn), evenly) : stillRates(0);
    if (central === 0) return () => pull;
    const first: Float64Array = new Float64Array(FRAME);
    const last: Float64Array = new Float64Array(FRAME);
    readAxes(from, begun, first);
    readAxes(to, ended, last);
    return (one, ball) => {
      const way = boundWay([first, one.from], [last, one.to], place, one.goes, seconds);
      const near = Math.max(ball, way.least);
      const cube = near * near * near;
      // If the cube or its reciprocal overflows, keep the inverse-square
      // magnitude as a remainder. Never infer a zero rate.
      if (near > 0 && (!Number.isFinite(cube) || !Number.isFinite(1 / cube))) {
        const peak = Number.isFinite(near) ? upperDiv(upperDiv(Math.abs(central), near), near) : Infinity;
        return addRates(pull, multiplyRates(share, { ...stillRates(0), rest: peak * (1 + SPARE) }));
      }
      return addRates(pull, scaleRates(multiplyRates(share, centreRates(way, ball, seconds)), Math.abs(central)));
    };
  };
}
