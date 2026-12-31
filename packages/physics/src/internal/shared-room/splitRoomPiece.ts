import type { RoomPiece } from "./RoomPiece";

/**
 * Split a flat convex piece by a plane.
 *
 * A side that reaches no farther than `grain` from the plane is given to the other side.
 *
 * @reference I. Sutherland and G. Hodgman, "Reentrant polygon clipping", 1974
 *
 * @param normal Of length one.
 * @param offset The height of the plane along the normal.
 * @returns The part above the plane and the part below it, `null` for one that is not there.
 */
export function splitRoomPiece(
  piece: RoomPiece,
  [nx, ny, nz]: readonly [number, number, number],
  offset: number,
  grain: number,
): { readonly over: RoomPiece | null; readonly under: RoomPiece | null } {
  const heights: number[] = [];
  let most: number = -Infinity;
  let least: number = Infinity;
  for (let i: number = 0; i < piece.length; i += 3) {
    const height: number = nx * piece[i]! + ny * piece[i + 1]! + nz * piece[i + 2]! - offset;
    heights.push(height);
    most = Math.max(most, height);
    least = Math.min(least, height);
  }
  if (most <= grain) return { over: null, under: piece };
  if (least >= -grain) return { over: piece, under: null };
  const over: number[] = [];
  const under: number[] = [];
  for (let i: number = 0; i < heights.length; ++i) {
    const next: number = (i + 1) % heights.length;
    const from: number = heights[i]!;
    const to: number = heights[next]!;
    const [x, y, z]: readonly number[] = piece.slice(3 * i, 3 * i + 3);
    if (from >= 0) over.push(x!, y!, z!);
    if (from <= 0) under.push(x!, y!, z!);
    if ((from > 0 && to < 0) || (from < 0 && to > 0)) {
      const share: number = from / (from - to);
      const cut: readonly number[] = [
        x! + (piece[3 * next]! - x!) * share,
        y! + (piece[3 * next + 1]! - y!) * share,
        z! + (piece[3 * next + 2]! - z!) * share,
      ];
      over.push(...cut);
      under.push(...cut);
    }
  }
  return { over, under };
}
