import type { ISoftBodyClosedSurface } from "./ISoftBodyClosedSurface";

/**
 * Read six times the signed volume from the oriented surface. Optionally sum
 * twice each triangle's area normal at its corners for pressure impulses.
 *
 * Jolt Physics 7f019b7 (MIT), SoftBodyMotionProperties::GetVolumeTimesSix.
 */
export function softBodyClosedVolumeTimesSix(
  surface: ISoftBodyClosedSurface,
  position: ArrayLike<number>,
  coordinates: Float64Array<ArrayBufferLike>,
  normals?: Float64Array<ArrayBufferLike>,
): number {
  const { particles, columns, rows, faces }: ISoftBodyClosedSurface = surface;
  const end: number = 3 * particles;
  for (let i: number = 0; i < end; ++i)
    coordinates[i] = position[i]! - position[i % 3]!;

  coordinates.fill(0, end);
  for (let axis: number = 0; axis < 3; ++axis)
    for (let column: number = 0; column < columns; ++column) {
      coordinates[end + axis] += coordinates[3 * column + axis]! / columns;
      coordinates[end + 3 + axis] +=
        coordinates[3 * ((rows - 1) * columns + column) + axis]! / columns;
    }

  normals?.fill(0);
  let six: number = 0;
  for (const [a, b, c] of faces) {
    const ax: number = coordinates[a]!;
    const ay: number = coordinates[a + 1]!;
    const az: number = coordinates[a + 2]!;
    const ux: number = coordinates[b]! - ax;
    const uy: number = coordinates[b + 1]! - ay;
    const uz: number = coordinates[b + 2]! - az;
    const vx: number = coordinates[c]! - ax;
    const vy: number = coordinates[c + 1]! - ay;
    const vz: number = coordinates[c + 2]! - az;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    six += ax * nx + ay * ny + az * nz;
    if (normals !== undefined) {
      normals[a] += nx;
      normals[a + 1] += ny;
      normals[a + 2] += nz;
      normals[b] += nx;
      normals[b + 1] += ny;
      normals[b + 2] += nz;
      normals[c] += nx;
      normals[c + 1] += ny;
      normals[c + 2] += nz;
    }
  }
  return six;
}
