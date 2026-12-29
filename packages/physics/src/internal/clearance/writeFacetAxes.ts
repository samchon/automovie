/** Project a facet on its normal and the three in-plane edge normals. Each interval follows its axis. */
export function writeFacetAxes(
  corners: Float64Array,
  axes: Float64Array,
  offset: number = 0,
): void {
  const x0: number = corners[offset]!;
  const y0: number = corners[offset + 1]!;
  const z0: number = corners[offset + 2]!;
  const x1: number = corners[offset + 3]!;
  const y1: number = corners[offset + 4]!;
  const z1: number = corners[offset + 5]!;
  const x2: number = corners[offset + 6]!;
  const y2: number = corners[offset + 7]!;
  const z2: number = corners[offset + 8]!;
  const ux: number = x1 - x0;
  const uy: number = y1 - y0;
  const uz: number = z1 - z0;
  const vx: number = x2 - x0;
  const vy: number = y2 - y0;
  const vz: number = z2 - z0;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  axisOf(0, nx, ny, nz);
  axisOf(5, uy * nz - uz * ny, uz * nx - ux * nz, ux * ny - uy * nx);
  const ex1: number = x2 - x1;
  const ey1: number = y2 - y1;
  const ez1: number = z2 - z1;
  axisOf(10, ey1 * nz - ez1 * ny, ez1 * nx - ex1 * nz, ex1 * ny - ey1 * nx);
  const ex2: number = x0 - x2;
  const ey2: number = y0 - y2;
  const ez2: number = z0 - z2;
  axisOf(15, ey2 * nz - ez2 * ny, ez2 * nx - ex2 * nz, ex2 * ny - ey2 * nx);

  function axisOf(at: number, x: number, y: number, z: number): void {
    const scale: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (scale === 0) {
      axes[at] = 0;
      axes[at + 1] = 0;
      axes[at + 2] = 0;
      axes[at + 3] = 0;
      axes[at + 4] = 0;
      return;
    }
    x /= scale;
    y /= scale;
    z /= scale;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    x /= length;
    y /= length;
    z /= length;
    axes[at] = x;
    axes[at + 1] = y;
    axes[at + 2] = z;
    const a: number = x * x0 + y * y0 + z * z0;
    const b: number = x * x1 + y * y1 + z * z1;
    const c: number = x * x2 + y * y2 + z * z2;
    axes[at + 3] = a < b ? (a < c ? a : c) : (b < c ? b : c);
    axes[at + 4] = a > b ? (a > c ? a : c) : (b > c ? b : c);
  }
}
