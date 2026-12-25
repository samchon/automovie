import type { IImpactContact } from "./IImpactContact";

/**
 * Prepare one touch from its three rows of the system.
 *
 * The part across the normal is turned into its own directions once, so friction is a
 * problem in one unknown each time.
 *
 * @param block The rows and columns of the touch, nine numbers, or one for a bound.
 * @param floor Mobility that is no more than what rounding left of nothing.
 */
export function prepareContact(
  row: number,
  block: Float64Array,
  floor: number,
  { friction, restitution, stated }: Pick<IImpactContact, "friction" | "restitution" | "stated">,
): IImpactContact {
  const base = {
    row,
    friction,
    restitution,
    stated,
    normal: block[0] > floor ? block[0] : 0,
  };
  if (block.length === 1)
    return { ...base, wide: false, values: [0, 0], direction: [1, 0], coupling: [0, 0] };
  const mixed: number = (block[5] + block[7]) / 2;
  const half: number = (block[4] - block[8]) / 2;
  const middle: number = (block[4] + block[8]) / 2;
  const radius: number = Math.sqrt(half * half + mixed * mixed);
  // Of the two forms of the same own direction the one without cancellation is taken.
  const [x, y]: [number, number] = half >= 0
    ? [half + radius, mixed]
    : [mixed, radius - half];
  const length: number = Math.sqrt(x * x + y * y);
  const direction: readonly [number, number] = length > 0
    ? [x / length, y / length]
    : [1, 0];
  const greater: number = middle + radius;
  const smaller: number = greater > 0
    ? (block[4] * block[8] - mixed * mixed) / greater
    : 0;
  const [along, aside]: [number, number] = [
    (block[1] + block[3]) / 2,
    (block[2] + block[6]) / 2,
  ];
  return {
    ...base,
    wide: true,
    values: [greater > floor ? greater : 0, smaller > floor ? smaller : 0],
    direction,
    coupling: [
      direction[0] * along + direction[1] * aside,
      direction[0] * aside - direction[1] * along,
    ],
  };
}
