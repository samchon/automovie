import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_BLUR } from "./FRAME_BLUR";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameGap } from "./IFrameGap";
import type { IFrameReader } from "./IFrameReader";
import type { IGapCase } from "./IGapCase";
import { boundSize } from "./boundSize";
import { boundTurned } from "./boundTurned";
import { chainFrameBound } from "./chainFrameBound";
import { prepareFrameBound } from "./prepareFrameBound";
import { readSize } from "./readSize";
import { sizeTimes } from "./sizeTimes";

/**
 * Prepare how far the acceleration of a field at a place can differ between two near states over a time.
 *
 * Outside of the ball that is pulled, `c / r²` changes by at most `2 c / r³` for each metre, and within it by `c / R³`. The way
 * between both places keeps at least the read distance, less that way itself and what both go over the time, from the centre.
 *
 * @param readAxes Reads its frame.
 * @returns What reads its frame once for a state, and bounds the acceleration at a place, or `null` where nothing tells how
 *   far the frame goes.
 */
export function prepareFieldGap(
  { size, even, central, in: axes }: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  readAxes: IFrameReader,
): ((given: Pick<IGapCase, "second" | "to" | "length" | "links" | "gaps" | "bounds">) => PlaceGap) | null {
  const bounder: IFrameBounder<IFrameGap> | null = chainFrameBound(axes, bodies, FRAME_GAPS);
  const mover: IFrameBounder | null = prepareFrameBound(axes, bodies);
  if (bounder === null || mover === null) return null;
  const evenly: number = even ? boundTurned(even) : 0;
  const strength: number = Math.abs(central);
  return ({ second, to, length, links, gaps, bounds }) => {
    const frame: Float64Array = new Float64Array(FRAME);
    readAxes(second, links, frame);
    const carrier: IFrameGap = bounder.read(second, to, gaps);
    const goes: IFrameBound = mover.read(second, to, bounds);
    const { greatest: times }: ReturnType<typeof boundSize> = boundSize(size, second, to);
    /** By how much the size can leave that at the begin. */
    const grows: number = Math.max(0, times - Math.abs(readSize(size, second)));
    /** How far the axes turn over the time. */
    const turns: number = Math.min(2, sizeTimes(goes.turning, length) * (1 + SPARE));
    return (place, moved, ball, speed) => {
      let greatest: number = evenly;
      let change: number = sizeTimes(carrier.turn, evenly);
      let strays: number = sizeTimes(turns, evenly);
      if (strength > 0) {
        const apart: number = (moved + carrier.place) * (1 + SPARE);
        /** Metres that both go against each other over the time. */
        const went: number = sizeTimes(speed + goes.speed, length) * (1 + SPARE);
        const far: number = upperHypot3(place[0]! - frame[0]!, place[1]! - frame[1]!, place[2]! - frame[2]!);
        const loose: number = (
          apart + went + FRAME_BLUR * (carrier.reach + went + upperHypot3(place[0]!, place[1]!, place[2]!))
        ) * (1 + SPARE);
        /** The least distance that counts on the way between both places. */
        const near: number = Math.max(ball, far * (1 - SPARE) - loose);
        const most: number = upperDiv(upperDiv(strength, near), near) * (1 + SPARE);
        const slope: number = far + loose <= ball * (1 - SPARE)
          ? upperDiv(most, ball)
          : 2 * upperDiv(most, near);
        greatest = (greatest + most) * (1 + SPARE);
        // Both places have no more than the greatest pull each.
        change = (change + Math.min(sizeTimes(slope, apart) * (1 + SPARE), 2 * most)) * (1 + SPARE);
        strays = (strays + Math.min(sizeTimes(slope, went) * (1 + SPARE), 2 * most)) * (1 + SPARE);
      }
      return {
        size: sizeTimes(times, greatest) * (1 + SPARE),
        change: sizeTimes(times, change) * (1 + SPARE),
        strays: length === 0 ? 0 : (sizeTimes(times, strays) + sizeTimes(grows, greatest)) * (1 + SPARE),
      };
    };
  };
}

/**
 * Bound the acceleration at a place that can differ by some metres.
 *
 * @param ball Metres of the radius of what is pulled there, 0 for a point.
 * @param speed Greatest speed of the place, metres per second.
 * @returns Its greatest size in either state at any second, how far it differs at one, and how far that of the state that is read
 *   leaves what it is at the begin, metres per second squared.
 */
type PlaceGap = (
  place: ArrayLike<number>,
  moved: number,
  ball: number,
  speed: number,
) => { readonly size: number; readonly change: number; readonly strays: number };
