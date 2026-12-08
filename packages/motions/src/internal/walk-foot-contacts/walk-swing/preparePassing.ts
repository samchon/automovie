import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { type IWalkFootEnd } from "../IWalkFootEnd";
import type { Passing } from "./Passing";

/**
 * Prepare how far a swing bows out from the stance foot it passes: on a curve
 * the straight chord between a foot's footprints cuts in toward the other foot, so
 * where it passes the stance foot it is brought out to the nearer of the two
 * widths the footprints themselves stood beside it at, and to no less than the
 * gait's step width, which a tight curve's footprints may close below. A
 * straight walk's chord keeps its width and does not bow.
 * Parameter side: The swinging foot.
 * Parameter width: The gait's step width, metres.
 * Returns: The reader, from its departing and landing ankles, world metres, and
 * the other foot's stance as the swing passes it, of the bow's amplitude on the
 * swing's raised-cosine profile, horizontal world metres, or undefined when the
 * chord keeps its width or never passes the stance foot.
 */
export function preparePassing(side: AutoMovieHumanSide, width: number): Passing {
  // The swinging foot's own side of the stance foot.
  const sign: number = side === "left" ? 1 : -1;
  return (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    stance: IWalkFootEnd,
  ): IAutoMovieVector3 | undefined => {
    const r: number = (humanFootHeading(stance.rotation) * Math.PI) / 180;
    const sine: number = Math.sin(r);
    const cosine: number = Math.cos(r);
    const out: IAutoMovieVector3 = {
      x: sign * cosine,
      y: 0,
      z: -sign * sine,
    };
    const { ankle } = stance;
    const a0: number = (from.x - ankle.x) * sine + (from.z - ankle.z) * cosine;
    const a1: number = (to.x - ankle.x) * sine + (to.z - ankle.z) * cosine;
    if (a0 >= 0 || a1 <= 0) return undefined;
    const u: number = -a0 / (a1 - a0);
    const d0: number = (from.x - ankle.x) * out.x + (from.z - ankle.z) * out.z;
    const d1: number = (to.x - ankle.x) * out.x + (to.z - ankle.z) * out.z;
    const short: number =
      Math.max(Math.min(d0, d1), width) - (d0 + (d1 - d0) * u);
    if (short <= 0) return undefined;
    // The swing lays the bow on its lift's raised-cosine profile over the
    // chord's progress (`walkFoot.prepareSwing`), so it is scaled to reach the
    // shortfall at the passing point, kept off the chord's ends.
    const at: number = Math.min(0.75, Math.max(0.25, u));
    return AutoMovieEngineVector3.scale(
      out,
      short / Math.sin(Math.PI * at) ** 2,
    );
  };
}
