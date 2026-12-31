import { upperHypot3 } from "../clearance/upperHypot3";
import type { RoomPiece } from "./RoomPiece";

/** Metres from a place to the farthest corner of a piece, rounded up. */
export function reachOfRoomPiece(
  piece: RoomPiece,
  [x, y, z]: readonly [number, number, number],
): number {
  let farthest: number = 0;
  for (let i: number = 0; i < piece.length; i += 3)
    farthest = Math.max(
      farthest,
      upperHypot3(Math.abs(piece[i]! - x), Math.abs(piece[i + 1]! - y), Math.abs(piece[i + 2]! - z)),
    );
  return farthest;
}
