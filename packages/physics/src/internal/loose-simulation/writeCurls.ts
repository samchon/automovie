import type { ILooseCase } from "./ILooseCase";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseLate } from "./ILooseLate";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseSystem } from "./ILooseSystem";
import { addDiagonal } from "./addDiagonal";
import { addForce } from "./addForce";
import { readCurl } from "./readCurl";
import { turnVectorBy } from "./turnVectorBy";

/** Share of the stiffness of a bend that holds a twist which nothing else holds. It moves nothing at the end. */
const FREE: number = 1 / 1_048_576;

/**
 * Write the resistance of cords to a bend and a twist where their pieces have an attitude.
 *
 * A piece has no inertia about itself, so its twist is where all moments on it balance. One that
 * a link carries has no twist of its own and hands its moment to that link.
 *
 * @param attitudes Those of all pieces, in line with the present places.
 * @param late The strains from which the rates count.
 * @returns The moments that links receive.
 */
export function writeCurls(
  { curls, clamps, owners }: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  attitudes: Float64Array,
  late: ILooseLate,
): readonly ILooseLoad[] {
  const { points: nodes, rigids, twists, forces, right, values, elimination: { starts, sizes, offsets } } = system;
  const carried: ReadonlyMap<number, ILooseClamp> = new Map(
    clamps.map((clamp) => [clamp.piece, clamp]),
  );
  const loads: ILooseLoad[] = [];
  for (const [number, curl] of curls.entries()) {
    const { turn, stiffness, moves, lines } = readCurl(curl, places, attitudes);
    const share: number = late.shares[owners[curl.points[0]]];
    const at: number = 4 * curl.pieces[0];
    const old: readonly number[] = turnVectorBy(
      [...attitudes.subarray(at, at + 4)],
      [...late.curls.subarray(3 * number, 3 * number + 3)],
    );
    const strain: readonly number[] = turn.map(
      (value, axis) => (1 + share) * value - share * old[axis],
    );
    const moment: readonly number[] = [0, 1, 2].map(
      (row) => stiffness[3 * row] * strain[0] + stiffness[3 * row + 1] * strain[1] + stiffness[3 * row + 2] * strain[2],
    );
    // Each unknown with the three numbers by which every one of its own turns both pieces.
    const parts: { readonly node: number; readonly wide: number; readonly move: readonly number[] }[] = curl.points.map(
      (point, k) => ({ node: nodes[point], wide: 3, move: moves[k] }),
    );
    for (const [k, piece] of curl.pieces.entries()) {
      const sign: 1 | -1 = k === 0 ? -1 : 1;
      const [x, y, z] = lines[k];
      if (twists[piece] >= 0)
        parts.push({ node: twists[piece], wide: 1, move: [sign * x, sign * y, sign * z] });
      const clamp: ILooseClamp | undefined = carried.get(piece);
      if (!clamp) continue;
      if (clamp.rigid >= 0)
        // Of a turn of the body the part along the piece twists it. The rest moves its points.
        parts.push({ node: rigids[clamp.rigid], wide: 6, move: [x, y, z].flatMap((
          value,
        ) => [0, 0, 0, sign * value * x, sign * value * y, sign * value * z]) });
      // What the bend asks of the piece about itself goes to the link behind it.
      const along: number = -sign *
        (x * moment[0] +
        y * moment[1] +
        z * moment[2]);
      const point: number = 3 * curl.points[k];
      loads.push({
        statement: -1,
        mover: clamp.rigid >= 0 ? -1 : clamp.mover,
        rigid: clamp.rigid,
        force: [0, 0, 0],
        moment: [along * x, along * y, along * z],
        point: [places[point], places[point + 1], places[point + 2]],
      });
    }
    for (const [k, point] of curl.points.entries())
      addForce(forces, point, [0, 1, 2].map((column) => moves[k][column] * moment[0] + moves[k][3 + column] * moment[1] + moves[k][6 + column] * moment[2]), -1);
    for (const { node, wide, move } of parts.slice(3)) {
      for (let k: number = 0; k < wide; ++k)
        right[starts[node] +
        k] -= move[k] * moment[0] + move[wide +
        k] * moment[1] + move[2 * wide +
        k] * moment[2];
      if (wide === 1)
        addDiagonal(system, node, 0, FREE * Math.max(curl.bend, curl.flat?.bend ?? 0));
    }
    for (const one of parts)
      for (const other of parts) {
        if (one.node < 0 || other.node < 0) continue;
        let place: number = offsets.get(one.node * sizes.length + other.node)!;
        for (let row: number = 0; row < one.wide; ++row)
          for (let column: number = 0; column < other.wide; ++column) {
            let sum: number = 0;
            for (let i: number = 0; i < 3; ++i)
              for (
              let j: number = 0;
              j < 3;
              ++j
            )
              sum += one.move[one.wide * i +
              row] * stiffness[3 * i +
              j] * other.move[other.wide * j +
              column];
            values[place++] += (1 + share) * sum;
          }
      }
  }
  return loads;
}
