import type { ISide } from "./ISide";

/**
 * A leg's factor on the lowering solved with or without its share.
 */
export function part({ bearing, weight }: ISide, shares: boolean): number {
  return bearing && weight < 1 ? (shares ? weight : 1 - weight) : 1;
}
