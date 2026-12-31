import type { RoomPiece } from "./RoomPiece";

/**
 * The centre of the area of a flat convex piece.
 *
 * Each line through it leaves at least four ninths of the area on either side.
 *
 * @reference B. Grünbaum, "Partitions of mass-distributions and of convex bodies by hyperplanes", 1960
 */
export function centreRoomPiece(piece: RoomPiece): [number, number, number] {
  const [x, y, z]: readonly number[] = piece;
  const sum: [number, number, number] = [0, 0, 0];
  let whole: number = 0;
  for (let i: number = 3; i + 3 < piece.length; i += 3) {
    const [ax, ay, az, bx, by, bz]: readonly number[] = [
      piece[i]! - x!, piece[i + 1]! - y!, piece[i + 2]! - z!,
      piece[i + 3]! - x!, piece[i + 4]! - y!, piece[i + 5]! - z!,
    ];
    const u: number = ay! * bz! - az! * by!;
    const v: number = az! * bx! - ax! * bz!;
    const w: number = ax! * by! - ay! * bx!;
    const area: number = Math.sqrt(u * u + v * v + w * w);
    whole += area;
    sum[0] += (area * (ax! + bx!)) / 3;
    sum[1] += (area * (ay! + by!)) / 3;
    sum[2] += (area * (az! + bz!)) / 3;
  }
  // An area too small for the numbers leaves the first corner.
  return whole === 0
    ? [x!, y!, z!]
    : [x! + sum[0] / whole, y! + sum[1] / whole, z! + sum[2] / whole];
}
