/**
 * Number the closest feature of a point and triangle, or of two edges.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Math/Distance/DISTANCE_TYPE.h`,
 * `Point_Triangle_Distance_Type` and `Edge_Edge_Distance_Type`. The
 * triangle's edge frames are orthogonal, so each 2 by 2 solve divides by
 * the squared axes.
 */
export function classifyGarmentPair(edges: boolean, y: Float64Array): number {
  return edges ? classifyEdges(y) : classifyPoint(y);
}

function classifyPoint(y: Float64Array): number {
  const ux: number = y[0]!, uy: number = y[1]!, uz: number = y[2]!;
  const wx: number = y[3]!, wy: number = y[4]!, wz: number = y[5]!;
  const vx: number = y[6]!, vy: number = y[7]!, vz: number = y[8]!;
  const nx: number = uy * wz - uz * wy;
  const ny: number = uz * wx - ux * wz;
  const nz: number = ux * wy - uy * wx;
  const along0: number = along(ux, uy, uz, vx, vy, vz);
  if (along0 > 0 && along0 < 1 && beyond(ux, uy, uz, vx, vy, vz, nx, ny, nz))
    return 3;
  const ex: number = wx - ux, ey: number = wy - uy, ez: number = wz - uz;
  const px: number = vx - ux, py: number = vy - uy, pz: number = vz - uz;
  const along1: number = along(ex, ey, ez, px, py, pz);
  if (along1 > 0 && along1 < 1 && beyond(ex, ey, ez, px, py, pz, nx, ny, nz))
    return 4;
  const qx: number = vx - wx, qy: number = vy - wy, qz: number = vz - wz;
  const along2: number = along(-wx, -wy, -wz, qx, qy, qz);
  if (along2 > 0 && along2 < 1 && beyond(-wx, -wy, -wz, qx, qy, qz, nx, ny, nz))
    return 5;
  if (along0 <= 0 && along2 >= 1) return 0;
  if (along1 <= 0 && along0 >= 1) return 1;
  if (along2 <= 0 && along1 >= 1) return 2;
  return 6;
}

/** Fraction of an edge reached by the foot of a point. */
function along(
  ex: number, ey: number, ez: number,
  px: number, py: number, pz: number,
): number {
  return (ex * px + ey * py + ez * pz) / (ex * ex + ey * ey + ez * ez);
}

/** Whether a point lies on or outside the edge within the triangle's plane. */
function beyond(
  ex: number, ey: number, ez: number,
  px: number, py: number, pz: number,
  nx: number, ny: number, nz: number,
): boolean {
  return (ey * nz - ez * ny) * px + (ez * nx - ex * nz) * py +
    (ex * ny - ey * nx) * pz >= 0;
}

function classifyEdges(y: Float64Array): number {
  const ux: number = y[0]!, uy: number = y[1]!, uz: number = y[2]!;
  const wx: number = y[3]!, wy: number = y[4]!, wz: number = y[5]!;
  const vx: number = y[6]!, vy: number = y[7]!, vz: number = y[8]!;
  const a: number = ux * ux + uy * uy + uz * uz;
  const b: number = ux * wx + uy * wy + uz * wz;
  const c: number = wx * wx + wy * wy + wz * wz;
  const d: number = ux * vx + uy * vy + uz * vz;
  const e: number = wx * vx + wy * vy + wz * vz;
  const whole: number = a * c - b * b;
  let td: number = whole;
  let tn: number;
  let inner: number = 8;
  const sn: number = b * e - c * d;
  if (sn <= 0) {
    tn = e;
    td = c;
    inner = 2;
  } else if (sn >= whole) {
    tn = e + b;
    td = c;
    inner = 5;
  } else {
    tn = a * e - b * d;
    if (tn > 0 && tn < td) {
      const nx: number = uy * wz - uz * wy;
      const ny: number = uz * wx - ux * wz;
      const nz: number = ux * wy - uy * wx;
      // Two coplanar or nearly parallel edges touch at an end point.
      if (nx * vx + ny * vy + nz * vz === 0 ||
          nx * nx + ny * ny + nz * nz < 1e-20 * a * c) {
        const near: boolean = sn < whole / 2;
        tn = near ? e : e + b;
        td = c;
        inner = near ? 2 : 5;
      }
    }
  }
  if (tn <= 0) return -d <= 0 ? 0 : -d >= a ? 3 : 6;
  if (tn >= td) return b - d <= 0 ? 1 : b - d >= a ? 4 : 7;
  return inner;
}
