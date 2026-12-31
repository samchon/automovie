import type { RoomPiece } from "./RoomPiece";

/**
 * Whether a flat convex piece lies between two parallel lines that are no farther apart than a
 * width. The narrowest such pair runs along one of its sides.
 *
 * @reference M. Houle and G. Toussaint, "Computing the width of a set", 1988
 */
export function isRoomPieceNarrow(piece: RoomPiece, width: number): boolean {
  for (let i: number = 0; i < piece.length; i += 3) {
    const next: number = (i + 3) % piece.length;
    const [x, y, z]: readonly number[] = piece.slice(i, i + 3);
    const [u, v, w]: readonly number[] = [
      piece[next]! - x!, piece[next + 1]! - y!, piece[next + 2]! - z!,
    ];
    const length: number = Math.sqrt(u! * u! + v! * v! + w! * w!);
    if (length === 0) continue;
    let farthest: number = 0;
    for (let j: number = 0; j < piece.length; j += 3) {
      const [a, b, c]: readonly number[] = [piece[j]! - x!, piece[j + 1]! - y!, piece[j + 2]! - z!];
      const p: number = v! * c! - w! * b!;
      const q: number = w! * a! - u! * c!;
      const r: number = u! * b! - v! * a!;
      farthest = Math.max(farthest, Math.sqrt(p * p + q * q + r * r) / length);
    }
    if (farthest <= width) return true;
  }
  return false;
}
