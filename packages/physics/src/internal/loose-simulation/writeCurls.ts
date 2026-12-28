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
    // Precompute `scaledK * M_other` once per active part to evaluate M_one^T (scaledK M_other) in 3 mults per entry.
    const factor: number = 1 + share;
    const k00: number = factor * stiffness[0]!;
    const k01: number = factor * stiffness[1]!;
    const k02: number = factor * stiffness[2]!;
    const k10: number = factor * stiffness[3]!;
    const k11: number = factor * stiffness[4]!;
    const k12: number = factor * stiffness[5]!;
    const k20: number = factor * stiffness[6]!;
    const k21: number = factor * stiffness[7]!;
    const k22: number = factor * stiffness[8]!;
    const active: { readonly node: number; readonly wide: number; readonly move: readonly number[]; readonly km: Float64Array }[] = [];
    for (let p: number = 0; p < parts.length; ++p) {
      const part = parts[p]!;
      if (part.node < 0) continue;
      const w: number = part.wide;
      const m: readonly number[] = part.move;
      const km: Float64Array = new Float64Array(3 * w);
      for (let col: number = 0; col < w; ++col) {
        const m0: number = m[col]!;
        const m1: number = m[w + col]!;
        const m2: number = m[2 * w + col]!;
        km[col] = k00 * m0 + k01 * m1 + k02 * m2;
        km[w + col] = k10 * m0 + k11 * m1 + k12 * m2;
        km[2 * w + col] = k20 * m0 + k21 * m1 + k22 * m2;
      }
      active.push({ node: part.node, wide: w, move: m, km });
    }
    for (let oi: number = 0; oi < active.length; ++oi) {
      const one = active[oi]!;
      const ow: number = one.wide;
      const om: readonly number[] = one.move;
      for (let oj: number = 0; oj < active.length; ++oj) {
        const other = active[oj]!;
        const cw: number = other.wide;
        const km: Float64Array = other.km;
        let place: number = offsets.get(one.node * sizes.length + other.node)!;
        for (let row: number = 0; row < ow; ++row) {
          const m0: number = om[row]!;
          const m1: number = om[ow + row]!;
          const m2: number = om[2 * ow + row]!;
          for (let col: number = 0; col < cw; ++col)
            values[place++] += m0 * km[col]! + m1 * km[cw + col]! + m2 * km[2 * cw + col]!;
        }
      }
    }
  }
  return loads;
}
