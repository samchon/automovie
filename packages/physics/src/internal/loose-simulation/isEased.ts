import type { ILooseSide } from "./ILooseSide";

/** Share of a depth below which a side did not give way. It is the rounding of the split. */
const NONE: number = 1 / 1_048_576;

/**
 * Whether every side that gives way tells in which time its compression runs out.
 *
 * @param first Metres by which the first side gives way.
 * @param depth Metres of both sides together.
 */
export function isEased(
  sides: readonly [ILooseSide, ILooseSide] | null,
  first: number,
  depth: number,
): sides is readonly [ILooseSide, ILooseSide] {
  return sides !== null &&
    [first, depth - first].every((own, side) => own <= NONE * depth || sides[side].damping !== null);
}
