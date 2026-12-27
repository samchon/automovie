/** Project a facet on its normal and the three in-plane edge normals. Each interval follows its axis. */
export function writeFacetAxes(
  corners: Float64Array,
  axes: Float64Array,
): void {
  const ux: number = corners[3]! - corners[0]!;
  const uy: number = corners[4]! - corners[1]!;
  const uz: number = corners[5]! - corners[2]!;
  const vx: number = corners[6]! - corners[0]!;
  const vy: number = corners[7]! - corners[1]!;
  const vz: number = corners[8]! - corners[2]!;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  axisOf(0, nx, ny, nz);
  for (let i: number = 0; i < 3; ++i) {
    const j: number = 3 * ((i + 1) % 3);
    const x: number = corners[j]! - corners[3 * i]!;
    const y: number = corners[j + 1]! - corners[3 * i + 1]!;
    const z: number = corners[j + 2]! - corners[3 * i + 2]!;
    axisOf(5 * (i + 1), y * nz - z * ny, z * nx - x * nz, x * ny - y * nx);
  }

  function axisOf(at: number, x: number, y: number, z: number): void {
    const scale: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (scale === 0) {
      axes.fill(0, at, at + 5);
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
    const a: number = x * corners[0]! + y * corners[1]! + z * corners[2]!;
    const b: number = x * corners[3]! + y * corners[4]! + z * corners[5]!;
    const c: number = x * corners[6]! + y * corners[7]! + z * corners[8]!;
    axes[at + 3] = Math.min(a, b, c);
    axes[at + 4] = Math.max(a, b, c);
  }
}
