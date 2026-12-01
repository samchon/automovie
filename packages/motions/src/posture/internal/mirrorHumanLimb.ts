import type { AutoMovieHumanLimb } from "@automovie/interface";

/*
 * The same limb on the other side.
 */
export function mirrorHumanLimb(limb: AutoMovieHumanLimb): AutoMovieHumanLimb {
  return (
    limb.startsWith("left") ? `right${limb.slice(4)}` : `left${limb.slice(5)}`
  ) as AutoMovieHumanLimb;
}
