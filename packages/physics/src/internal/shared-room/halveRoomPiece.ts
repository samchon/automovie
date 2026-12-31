import type { RoomPiece } from "./RoomPiece";
import { splitRoomPiece } from "./splitRoomPiece";

/**
 * Split a piece at its centre, across the way from there to its farthest corner.
 *
 * @returns `null` for a piece no greater than the grain.
 */
export function halveRoomPiece(
  piece: RoomPiece,
  [x, y, z]: readonly [number, number, number],
  grain: number,
): readonly [RoomPiece, RoomPiece] | null {
  let way: readonly [number, number, number] = [0, 0, 0];
  let farthest: number = 0;
  for (let i: number = 0; i < piece.length; i += 3) {
    const u: number = piece[i]! - x;
    const v: number = piece[i + 1]! - y;
    const w: number = piece[i + 2]! - z;
    const length: number = Math.sqrt(u * u + v * v + w * w);
    if (length <= farthest) continue;
    farthest = length;
    way = [u / length, v / length, w / length];
  }
  if (farthest === 0) return null;
  const { over, under }: ReturnType<typeof splitRoomPiece> = splitRoomPiece(
    piece,
    way,
    way[0] * x + way[1] * y + way[2] * z,
    grain,
  );
  return over === null || under === null ? null : [over, under];
}
