import type { IRoomCell } from "./IRoomCell";
import type { RoomPiece } from "./RoomPiece";
import { splitRoomPiece } from "./splitRoomPiece";

/**
 * Cut off a flat convex piece what lies in a cell up to a height.
 *
 * @returns What is left, or `null` where nothing was cut off.
 */
export function cutRoomCell(
  piece: RoomPiece,
  { axis: [x, y, z], feet, ways, both }: IRoomCell,
  height: number,
  grain: number,
): readonly RoomPiece[] | null {
  const left: RoomPiece[] = [];
  let core: RoomPiece = piece;
  /** Take the part above a plane through a foot off the core. False when nothing is below it. */
  function trim(towards: readonly [number, number, number], foot: number, beyond: number): boolean {
    const offset: number =
      towards[0] * feet[foot]! + towards[1] * feet[foot + 1]! + towards[2] * feet[foot + 2]! + beyond;
    const { over, under }: ReturnType<typeof splitRoomPiece> = splitRoomPiece(core, towards, offset, grain);
    if (under === null) return false;
    if (over !== null) left.push(over);
    core = under;
    return true;
  }
  if (!trim([x, y, z], 0, height) || !trim([-x, -y, -z], 0, both ? height : 0)) return null;
  for (let from: number = 0; from < feet.length; from += 3) {
    const to: number = (from + 3) % feet.length;
    // The side between two corners holds their way at the height of one metre and the way of one.
    const [u, v, w]: readonly number[] = [0, 1, 2].map(
      (axis: number): number =>
        feet[to + axis]! - feet[from + axis]! + ways[to + axis]! - ways[from + axis]!,
    );
    const [a, b, c]: readonly number[] = [ways[from]!, ways[from + 1]!, ways[from + 2]!];
    const [p, q, r]: readonly number[] = [v! * c! - w! * b!, w! * a! - u! * c!, u! * b! - v! * a!];
    const length: number = Math.sqrt(p! * p! + q! * q! + r! * r!);
    if (length !== 0 && !trim([p! / length, q! / length, r! / length], from, 0)) return null;
  }
  return left;
}
