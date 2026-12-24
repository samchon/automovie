import { type Box3, type Plane, Vector3 } from "three";

/** The corner of a box that lies farthest along a plane's normal, or against it. */
export function boxCornerAlong(
  box: Box3,
  { normal }: Plane,
  side: "inward" | "outward",
): Vector3 {
  const [along, against]: [Vector3, Vector3] =
    side === "inward" ? [box.max, box.min] : [box.min, box.max];
  return new Vector3(
    normal.x >= 0 ? along.x : against.x,
    normal.y >= 0 ? along.y : against.y,
    normal.z >= 0 ? along.z : against.z,
  );
}
