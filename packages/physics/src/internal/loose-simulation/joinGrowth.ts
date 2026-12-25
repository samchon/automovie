import type { ILooseGrowth } from "./ILooseGrowth";
import { joinOrigins } from "./joinOrigins";

/** Trace points and pieces through two changes that follow each other. `null` is none. */
export function joinGrowth(
  first: ILooseGrowth | null,
  second: ILooseGrowth | null,
): ILooseGrowth | null {
  if (!first || !second) return first ?? second;
  return {
    ...joinOrigins(first, second),
    pieces: second.pieces.map((piece) => first.pieces[piece]),
  };
}
