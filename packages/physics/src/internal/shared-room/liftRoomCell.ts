import type { IRoomCell } from "./IRoomCell";
import type { RoomPiece } from "./RoomPiece";

/** The section of a cell at a height, metres. */
export function liftRoomCell({ feet, ways }: IRoomCell, height: number): RoomPiece {
  return feet.map((foot: number, i: number): number => foot + ways[i]! * height);
}
