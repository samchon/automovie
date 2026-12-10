import type { IClimbStairsPrintsRun } from "./IClimbStairsPrintsRun";

/**
 * Centre a fitting sole, or keep a longer one a margin off the riser it
 * faces and let it overhang the open nosing.
 *
 * Going up, the riser ahead rises from the tread's far edge, so the toe stops
 * a margin short of it and the heel hangs back over the nosing behind. Going
 * down, the riser behind rises from the tread's near edge, so the heel stands
 * a margin onto the tread and the forefoot hangs over the nosing ahead. The
 * last tread is the landing: it has no riser ahead, and the heel stands a
 * margin onto it either way. At the fitting length every rule centres the
 * sole, so a heel moves continuously with the sole's length.
 *
 * @param stairs The flight's first nosing, tread and count.
 * @param length The sole's heel-to-toe length along the flight, metres.
 * @param margin The least distance a sole keeps from a riser, metres.
 * @param sign 1 up the flight, -1 down it.
 * @returns Where the heel stands along the flight on a tread, metres.
 */
export function prepareClimbStairsPrintsHeelOnTread(
  stairs: IClimbStairsPrintsRun,
  length: number,
  margin: number,
  sign: number,
): (level: number) => number {
  const { first, tread, count }: IClimbStairsPrintsRun = stairs;
  if (length <= tread - 2 * margin) {
    const ahead: number = (tread - length) / 2;
    return (level: number): number => first + (level - 1) * tread + ahead;
  }
  return (level: number): number => {
    const edge: number = first + (level - 1) * tread;
    return sign > 0 && level !== count
      ? edge + tread - margin - length
      : edge + margin;
  };
}
