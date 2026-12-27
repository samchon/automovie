import type { IAutoMovieRigLooseCord } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseCurl } from "./ILooseCurl";
import { turnBetween } from "./turnBetween";
import { turnVectorBy } from "./turnVectorBy";

/** Cosine of the greatest bend of a cord at rest that counts as straight, 0.08 degrees. */
const STRAIGHT: number = 1 - 1 / 1_048_576;

/**
 * List where neighbouring pieces of cords resist a bend.
 *
 * A cord that is straight at rest keeps its bend through its places alone. One with a bent
 * rest shape turns that shape along when it twists, so each of its pieces has an attitude. So
 * has one whose stress runs ahead, because the rate of a bend counts in the axes of the cord,
 * and a flat one, because its two resistances to a bend turn with it.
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
  for (
    const [number, { cord, start, pieces: own, mesh: { parents } }] of
    cords.entries()
  ) {
    const flat: IAutoMovieRigLooseCord.IFlat | null = cord.flat && cord.flat.bend !== cord.bend
      ? cord.flat
      : null;
    if (cord.bend === 0 && !flat) continue;
    const behind: Map<number, number> = new Map(
      Array.from({ length: own }, (_, k) => [
        pieces[2 * (start + k)],
        start + k,
      ]),
    );
    const joined: { readonly points: readonly [number, number, number]; readonly both: readonly [number, number]; readonly ways: readonly (readonly number[])[]; readonly half: number; readonly even: number }[] = [];
    for (let piece: number = start; piece < start + own; ++piece) {
      const [a, b]: [number, number] = [
        pieces[2 * piece],
        pieces[2 * piece + 1],
      ];
      const next: number | undefined = behind.get(b);
      if (next === undefined || next === piece) continue;
      const c: number = pieces[2 * next + 1];
      const [d, e]: readonly (readonly number[])[] = [[a, b], [b, c]].map(
        ([from, to]) =>
          [0, 1, 2].map((axis) => rest[3 * to + axis] - rest[3 * from + axis]),
      );
      const [long, wide]: readonly number[] = [d, e].map(([x, y, z]) =>
        Math.sqrt(x * x + y * y + z * z),
      );
      joined.push({
        points: [a, b, c],
        both: [piece, next],
        ways: [d.map((value) => value / long), e.map((value) => value / wide)],
        half: (long + wide) / 2,
        even: (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (long * wide),
      });
    }
    const curled: boolean = flat !== null ||
      shaped[number] ||
      (cord.retardation ??
      0) > 0 ||
      joined.some((
      { even },
    ) => even < STRAIGHT);
    for (const { points: [a, b, c], both, ways, half } of joined)
      if (curled)
        curls.push({
          points: [a, b, c], pieces: both, bend: cord.bend / half, twist: cord.twist / half,
          flat: flat && { bend: flat.bend / half, sides: sidesOf(ways, both.map((
            piece,
          ) => [...flat.out.subarray(3 * parents[piece - start], 3 * parents[piece - start] + 3)])) },
        });
      else bends.push([a, b, c, cord.bend / half]);
  }
  return { bends, curls };
}

/** Lay the directions out of a flat side square to both pieces, and on the same side of the cord. */
function sidesOf(
  ways: readonly (readonly number[])[],
  outs: readonly (readonly number[])[],
): ILooseCurl.IFlat["sides"] {
  const [first, second]: readonly (readonly number[])[] = outs.map((out, k) => {
    const [x, y, z]: readonly number[] = ways[k];
    const along: number = out[0] * x + out[1] * y + out[2] * z;
    const across: readonly number[] = [
      out[0] - along * x,
      out[1] - along * y,
      out[2] - along * z,
    ];
    const size: number = Math.sqrt(
      across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
    );
    return size > 0 ? across.map((value) => value / size) : [0, 0, 0];
  });
  const [u, v, w]: readonly number[] = turnVectorBy(
    turnBetween(ways[0], ways[1]),
    first,
  );
  const sign: 1 | -1 = u * second[0] + v * second[1] + w * second[2] < 0
    ? -1
    : 1;
  return [
    { line: ways[0], out: first },
    { line: ways[1], out: second.map((value) => sign * value) },
  ];
}
