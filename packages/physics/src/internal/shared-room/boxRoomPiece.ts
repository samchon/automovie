import type { RoomPiece } from "./RoomPiece";

/** Least and greatest corner of a piece. */
export function boxRoomPiece(piece: RoomPiece): readonly number[] {
  const box: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < piece.length; ++i) {
    const axis: number = i % 3;
    box[axis] = Math.min(box[axis]!, piece[i]!);
    box[axis + 3] = Math.max(box[axis + 3]!, piece[i]!);
  }
  return box;
}
