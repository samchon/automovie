import type { ILooseEnd } from "./ILooseEnd";
import { readAlong } from "./readAlong";
import { readAlongSite } from "./readAlongSite";

/**
 * Give an end that goes along a cord as the two points between which it lies at a second. Every other end stays as it is.
 *
 * The place itself takes no part in the weights of the cord. So the cord runs through it as its length says, and
 * whatever pulls it is shared by both points. Its axes, where somebody asks for them, are told by the cord there.
 */
export function spotEnd(end: ILooseEnd, second: number, side: "left" | "right" = "right"): ILooseEnd {
  const { along, ...own } = end;
  if (!along) return end;
  const { reach, share } = readAlong(along, second, side);
  return {
    ...own,
    points: [reach.a, reach.b],
    weights: [1 - share, share],
    ...(along.axes ? { site: readAlongSite(along, along.axes, reach, share) } : {}),
  };
}
