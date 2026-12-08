import { Box3, Plane, Vector3 } from "three";

/**
 * The vertices of the box's part on the inner side of the plane: kept corners
 * and edge crossings.
 */
export function clipBox(box: Box3, plane: Plane): Vector3[] {
  const corners: Vector3[] = Array.from(
    { length: 8 },
    (_: unknown, i: number): Vector3 =>
      new Vector3(
        i & 1 ? box.max.x : box.min.x,
        i & 2 ? box.max.y : box.min.y,
        i & 4 ? box.max.z : box.min.z,
      ),
  );
  const distances: number[] = corners.map((corner: Vector3): number =>
    plane.distanceToPoint(corner),
  );
  const points: Vector3[] = corners.filter(
    (_: Vector3, i: number): boolean => distances[i]! >= 0,
  );

  // A box edge joins two corners that differ in one coordinate bit.
  for (let i: number = 0; i < 8; ++i)
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      const a: number = distances[i]!;
      const b: number = distances[i | bit]!;
      if (a >= 0 !== b >= 0)
        points.push(
          new Vector3().lerpVectors(
            corners[i]!,
            corners[i | bit]!,
            a / (a - b),
          ),
        );
    }
  return points;
}
