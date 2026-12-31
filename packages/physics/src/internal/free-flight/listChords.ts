import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightChord } from "./IFlightChord";
import type { IFlightSurface } from "./IFlightSurface";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { placeOnSurface } from "./placeOnSurface";

/**
 * Cut a movement over a solid into straight ways that it leaves by a known length only.
 *
 * Between two seconds a time `s` apart a way with an acceleration of at most `a` is within `a s² / 8` of the straight way
 * that takes the same time evenly. The way is that in the frame of the solid. There the centre at `x` that slides by
 * `v` has beside its own acceleration that of the solid, `ω' × x`, `ω × (ω × x)` and `2 ω × v`.
 *
 * A solid that moves cuts the ways at its knots, since its rates jump there.
 *
 * @param way A movement without a knot.
 * @param most Metres that each part may be off, as long as no more than {@link CHORDS} are needed for it.
 */
export function listChords(
  surface: Pick<IFlightSurface, "isGround">,
  solid: AutoMoviePhysicsInfluencePreparing.IMove,
  way: Pick<IFlightWay, "start" | "end" | "read" | "pace">,
  most: number,
): readonly IFlightChord[] {
  const { start, end } = way;
  const isStill: boolean = surface.isGround || standsWithin(solid, start, end);
  const marks: readonly number[] = isStill
    ? [start, end]
    : [...new Set([start, ...listFrameSeconds(solid, start, end), end])].sort((a, b) => a - b);
  const state: Float64Array = new Float64Array(STATE);
  const place = (second: number, side: "left" | "right"): ReturnType<typeof placeOnSurface> => {
    way.read(second, state, side);
    return placeOnSurface(surface, solid, second, { x: state[0]!, y: state[1]!, z: state[2]! }, side);
  };
  const chords: IFlightChord[] = [];
  for (let k: number = 1; k < marks.length; ++k) {
    const [from, to]: [number, number] = [marks[k - 1]!, marks[k]!];
    let last: number = from;
    let before: ReturnType<typeof placeOnSurface> = place(from, "right");
    const bend: number = boundBend(from, to, before.point);
    const count: number = bend < Infinity
      ? Math.min(CHORDS, Math.max(1, Math.ceil((to - from) * Math.sqrt(bend / (8 * most)))))
      : 1;
    for (let part: number = 1; part <= count; ++part) {
      const isLast: boolean = part === count;
      const second: number = isLast ? to : from + ((to - from) * part) / count;
      const after: ReturnType<typeof placeOnSurface> = place(second, isLast ? "left" : "right");
      const seconds: number = upperSum(second, -last);
      chords.push({
        from: before.point,
        to: after.point,
        off: upperSum(
          upperProduct(bend, upperProduct(seconds, seconds)) / 8,
          upperSum(before.blur, after.blur),
        ),
      });
      [last, before] = [second, after];
    }
  }
  return chords;

  /** Bound the acceleration of the centre in the frame of the solid. */
  function boundBend(from: number, to: number, { x, y, z }: IAutoMovieVector3): number {
    if (!way.pace) return Infinity;
    const { speed, acceleration }: AutoMoviePhysicsInfluencePreparing.IPace = way.pace(from, to);
    if (isStill) return acceleration;
    const own: IFrameBound = boundMove(solid, from, to);
    const slide: number = upperSum(speed, own.speed);
    const reach: number = upperSum(upperHypot3(x, y, z), upperProduct(slide, upperSum(to, -from)));
    return upperSum(
      upperSum(acceleration, own.acceleration),
      upperSum(
        upperProduct(upperSum(own.twist, upperProduct(own.turning, own.turning)), reach),
        upperProduct(2 * own.turning, slide),
      ),
    );
  }
}

/**
 * Greatest number of straight ways for one part of a movement, dimensionless. What bends so much that it needs more is told
 * by the greater length that it is off, and the caller takes a shorter movement.
 */
const CHORDS: number = 1_024;
