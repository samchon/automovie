import type { IClippedCorner } from "./IClippedCorner";

/**
 * Cut a face, an edge or a point to what lies over another face.
 *
 * Each edge of the other face bounds a half of space, and the outline is cut by one after
 * the other.
 *
 * @param outline The corners in order. One and two corners are no closed outline.
 * @param face The corners of the other face, counter-clockwise seen from outside.
 * @param normal Its outward unit normal.
 * @param edges How many edges the outline has. Those of the face are counted from there on.
 * @reference Sutherland and Hodgman, Reentrant polygon clipping, Communications of the ACM
 *   17, 1974.
 */
export function clipFace(
  outline: readonly IClippedCorner[],
  face: readonly (readonly number[])[],
  normal: readonly number[],
  edges: number,
): readonly IClippedCorner[] {
  let kept: readonly IClippedCorner[] = outline;
  const closed: boolean = outline.length > 2;
  for (const [side, from] of face.entries()) {
    const to: readonly number[] = face[(side + 1) % face.length];
    const [x, y, z]: readonly number[] = [0, 1, 2].map(
      (axis) => to[axis] - from[axis],
    );
    const out: readonly number[] = [
      y * normal[2] - z * normal[1],
      z * normal[0] - x * normal[2],
      x * normal[1] - y * normal[0],
    ];
    const beyond: readonly number[] = kept.map(({ place }) =>
      [0, 1, 2].reduce(
        (sum, axis) => sum + out[axis] * (place[axis] - from[axis]),
        0,
      ),
    );
    const next: IClippedCorner[] = [];
    for (const [k, one] of kept.entries()) {
      const inside: boolean = beyond[k] <= 0;
      if (inside) next.push(one);
      if (!closed && k + 1 === kept.length) continue;
      const other: IClippedCorner = kept[(k + 1) % kept.length];
      const far: number = beyond[(k + 1) % kept.length];
      if (inside === (far <= 0)) continue;
      const share: number = beyond[k] / (beyond[k] - far);
      const place: readonly [number, number, number] = [
        one.place[0] + share * (other.place[0] - one.place[0]),
        one.place[1] + share * (other.place[1] - one.place[1]),
        one.place[2] + share * (other.place[2] - one.place[2]),
      ];
      next.push(
        inside
          ? { place, corner: -1, before: one.behind, behind: edges + side }
          : { place, corner: -1, before: edges + side, behind: one.behind },
      );
    }
    kept = next;
  }
  return kept;
}
