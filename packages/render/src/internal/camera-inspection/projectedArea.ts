import { Matrix4, Vector3 } from "three";

/**
 * Absolute area of the polygon's projection in normalized device units
 * (shoelace formula).
 */
export function projectedArea(
  polygon: readonly Vector3[],
  count: number,
  projection: Matrix4,
  scratch: Vector3[],
): number {
  const e: readonly number[] = projection.elements;
  const e0: number = e[0]!;
  const e1: number = e[1]!;
  const e3: number = e[3]!;
  const e4: number = e[4]!;
  const e5: number = e[5]!;
  const e7: number = e[7]!;
  const e8: number = e[8]!;
  const e9: number = e[9]!;
  const e11: number = e[11]!;
  const e12: number = e[12]!;
  const e13: number = e[13]!;
  const e15: number = e[15]!;
  if (count === 3) {
    const p0: Vector3 = polygon[0]!;
    const p1: Vector3 = polygon[1]!;
    const p2: Vector3 = polygon[2]!;
    const w0: number = 1 / (e3 * p0.x + e7 * p0.y + e11 * p0.z + e15);
    const x0: number = (e0 * p0.x + e4 * p0.y + e8 * p0.z + e12) * w0;
    const y0: number = (e1 * p0.x + e5 * p0.y + e9 * p0.z + e13) * w0;
    const w1: number = 1 / (e3 * p1.x + e7 * p1.y + e11 * p1.z + e15);
    const x1: number = (e0 * p1.x + e4 * p1.y + e8 * p1.z + e12) * w1;
    const y1: number = (e1 * p1.x + e5 * p1.y + e9 * p1.z + e13) * w1;
    const w2: number = 1 / (e3 * p2.x + e7 * p2.y + e11 * p2.z + e15);
    const x2: number = (e0 * p2.x + e4 * p2.y + e8 * p2.z + e12) * w2;
    const y2: number = (e1 * p2.x + e5 * p2.y + e9 * p2.z + e13) * w2;
    return (
      Math.abs(
        x0 * y1 - x1 * y0 + (x1 * y2 - x2 * y1) + (x2 * y0 - x0 * y2),
      ) / 2
    );
  }
  for (let k: number = 0; k < count; ++k) {
    const p: Vector3 = polygon[k]!;
    const w: number = 1 / (e3 * p.x + e7 * p.y + e11 * p.z + e15);
    const out: Vector3 = scratch[k]!;
    out.x = (e0 * p.x + e4 * p.y + e8 * p.z + e12) * w;
    out.y = (e1 * p.x + e5 * p.y + e9 * p.z + e13) * w;
  }
  let twice: number = 0;
  for (let k: number = 0; k < count; ++k) {
    const a: Vector3 = scratch[k]!;
    const b: Vector3 = scratch[k + 1 === count ? 0 : k + 1]!;
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}
