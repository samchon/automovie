import type { ILooseCurl } from "./ILooseCurl";
import { alignTurn } from "./alignTurn";
import { readCurlTurn } from "./readCurlTurn";
import { readWay } from "./readWay";
import { turnVectorBy } from "./turnVectorBy";

/**
 * Read a bend and a twist from the attitudes of two neighbouring pieces.
 *
 * The attitudes turn the rest shape into the world, so a cord that keeps its shape has equal
 * ones, however it is bent at rest. A flat cord has a resistance of its own to a turn about the
 * direction out of its flat side, which goes with the mean of both pieces.
 *
 * @reference Bergou, Wardetzky, Robinson, Audoly and Grinspun, Discrete elastic rods, ACM
 *   TOG 27(3), 2008, section 4.2: bend and twist energy with a bent rest shape.
 * @reference Deul, Kugelstadt, Weiler and Bender, Direct position-based solver for stiff rods, Comput. Graph.
 *   Forum 37, 2018: one turn for each pair of neighbours.
 */
export function readCurl(
  curl: ILooseCurl,
  places: Float64Array,
  attitudes: Float64Array,
): ICurled {
  const { points: [a, b, c], pieces, bend, twist, flat } = curl;
  const first: ReturnType<typeof readWay> = readWay(places, a, b);
  const second: ReturnType<typeof readWay> = readWay(places, b, c);
  const line: [number, number, number] = [
    first.unit[0] + second.unit[0],
    first.unit[1] + second.unit[1],
    first.unit[2] + second.unit[2],
  ];
  const size: number = Math.sqrt(
    line[0] * line[0] + line[1] * line[1] + line[2] * line[2],
  );
  // Folded flat back it has no line, and only the bend counts.
  for (let axis: number = 0; axis < 3; ++axis)
    line[axis] = size > 0 ? line[axis] / size : 0;
  /** Out of the flat side, square to the line. Where both sides cancel, the cord bends as over its flat side. */
  let out: readonly number[] = [0, 0, 0];
  if (flat) {
    const both: readonly (readonly number[])[] = flat.sides.map(
      ({ line: rest, out: own }, k) => {
        const at: number = 4 * pieces[k];
        return turnVectorBy(
          alignTurn(
            [...attitudes.subarray(at, at + 4)],
            rest,
            (k === 0 ? first : second).unit,
          ),
          own,
        );
      },
    );
    const sum: readonly number[] = both[0].map(
      (value, axis) => value + both[1][axis],
    );
    const along: number = sum[0] * line[0] +
      sum[1] * line[1] +
      sum[2] * line[2];
    const across: readonly number[] = sum.map(
      (value, axis) => value - along * line[axis],
    );
    const wide: number = Math.sqrt(
      across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
    );
    if (wide > 0) out = across.map((value) => value / wide);
  }
  const near: readonly number[] = turnOfWay(first);
  const far: readonly number[] = turnOfWay(second);
  const stiffness: number[] = [];
  for (let row: number = 0; row < 3; ++row)
    for (let column: number = 0; column < 3; ++column)
      stiffness.push((row === column ? bend : 0) + (twist - bend) * line[row] * line[column] + (flat ? (flat.bend - bend) * out[row] * out[column] : 0));
  return {
    turn: readCurlTurn(curl, attitudes),
    lines: [first.unit, second.unit],
    moves: [near, near.map((value, k) => -value - far[k]), far],
    stiffness,
  };
}

/** How a piece turns when its second point moves against its first one, row by row. */
function turnOfWay(
  { unit: [i, j, k], length }: ReturnType<typeof readWay>,
): readonly number[] {
  const [x, y, z]: [number, number, number] = [
    i / length,
    j / length,
    k / length,
  ];
  return [0, -z, y, z, 0, -x, -y, x, 0];
}

/** How two pieces are bent and twisted against each other beyond their rest shape. */
interface ICurled {
  /** The turn from the first piece to the second, radians in world axes. */
  readonly turn: readonly [number, number, number];

  /** Newton metres in world axes for such a turn, row by row. */
  readonly stiffness: readonly number[];

  /** How the turn follows a movement of the first, the second and the third point, row by row. */
  readonly moves: readonly (readonly number[])[];

  /** Directions of both pieces. A twist of the first counts against the turn, one of the second for it. */
  readonly lines: readonly [readonly [number, number, number], readonly [number, number, number]];
}
