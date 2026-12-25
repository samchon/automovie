import type * as THREE from "three";

/** Read a vertex of a joined topology in the piece it comes from, under its number there. */
export function atPieceVertex<Result>(
  pieces: readonly THREE.Mesh[],
  vertex: number,
  read: (piece: number, vertex: number) => Result,
): Result {
  let piece: number = 0;
  let local: number = vertex;
  for (; piece < pieces.length - 1; ++piece) {
    const count: number = pieces[piece]!.geometry.getAttribute(
      "position",
    ).count;
    if (local < count) break;
    local -= count;
  }
  return read(piece, local);
}
