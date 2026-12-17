import type { IKey } from "./IKey";

/** A value held between a rise and a fall, shares of the length. */
export function plateau(
  length: number,
  rise: number,
  fall: number,
): readonly IKey[] {
  return [
    [0, 0],
    [rise * length, 1],
    [(1 - fall) * length, 1],
    [length, 0],
  ];
}
