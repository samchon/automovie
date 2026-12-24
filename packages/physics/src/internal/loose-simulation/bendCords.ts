import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseCurl } from "./ILooseCurl";

/** Cosine of the greatest bend of a cord at rest that counts as straight, 0.08 degrees. */
const STRAIGHT: number = 1 - 1 / 1_048_576;

/**
 * List where neighbouring pieces of cords resist a bend.
 *
 * A cord that is straight at rest keeps its bend through its places alone. One with a bent
 * rest shape turns that shape along when it twists, so each of its pieces has an attitude. So
 * has one whose stress runs ahead, because the rate of a bend counts in the axes of the cord.
 *
 * @param pieces Two points of each piece of all cords.
 * @param rest Rest places of all points.
 * @param shaped Whether each cord has or gets another rest shape.
 */
export function bendCords(
  cords: readonly ILooseCord[],
  pieces: readonly number[],
  rest: Float64Array,
  shaped: readonly boolean[],
): Pick<ILooseCase, "bends" | "curls"> {
  const bends: [number, number, number, number][] = [];
  const curls: ILooseCurl[] = [];
  for (const [number, { cord, start, pieces: own }] of cords.entries()) {
    if (cord.bend === 0) continue;
    const behind: Map<number, number> = new Map(Array.from({ length: own }, (_, k) => [pieces[2 * (start + k)], start + k]));
    const joined: { readonly points: readonly [number, number, number]; readonly both: readonly [number, number]; readonly half: number; readonly even: number }[] = [];
    for (let piece: number = start; piece < start + own; ++piece) {
      const [a, b]: [number, number] = [pieces[2 * piece], pieces[2 * piece + 1]];
      const next: number | undefined = behind.get(b);
      if (next === undefined || next === piece) continue;
      const c: number = pieces[2 * next + 1];
      const [d, e]: readonly (readonly number[])[] = [[a, b], [b, c]].map(([from, to]) => [0, 1, 2].map((axis) => rest[3 * to + axis] - rest[3 * from + axis]));
      const [long, wide]: readonly number[] = [d, e].map(([x, y, z]) => Math.sqrt(x * x + y * y + z * z));
      joined.push({ points: [a, b, c], both: [piece, next], half: (long + wide) / 2, even: (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (long * wide) });
    }
    const curled: boolean = shaped[number] || (cord.retardation ?? 0) > 0 || joined.some(({ even }) => even < STRAIGHT);
    for (const { points: [a, b, c], both, half } of joined)
      if (curled) curls.push({ points: [a, b, c], pieces: both, bend: cord.bend / half, twist: cord.twist / half });
      else bends.push([a, b, c, cord.bend / half]);
  }
  return { bends, curls };
}
