import type { IAutoMovieRigSolid } from "@automovie/interface";

/**
 * Read a sphere around a solid, in the axes of its link.
 *
 * @returns Middle and radius in metres, or `null` for a ground.
 */
export function readSolidSphere(
  solid: IAutoMovieRigSolid,
): [x: number, y: number, z: number, radius: number] | null {
  if (solid.kind === "terrain") return null;
  const { position, rotation } = solid.transform;
  if (solid.kind !== "mesh" && !("points" in solid)) {
    const { x, y, z } = position;
    if (solid.kind === "sphere") return [x, y, z, solid.radius];
    if (solid.kind === "capsule") return [x, y, z, solid.radius + solid.halfLength];
    if (solid.kind === "cylinder")
      return [x, y, z, Math.sqrt(solid.radius * solid.radius + solid.halfLength * solid.halfLength)];
    const half = solid.halfExtents;
    return [x, y, z, Math.sqrt(half.x * half.x + half.y * half.y + half.z * half.z)];
  }
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  if (solid.kind === "mesh") {
    const positions = solid.positions;
    for (let k: number = 0; k + 2 < positions.length; k += 3) {
      const px: number = positions[k]!;
      const py: number = positions[k + 1]!;
      const pz: number = positions[k + 2]!;
      if (px < lowX) lowX = px;
      if (py < lowY) lowY = py;
      if (pz < lowZ) lowZ = pz;
      if (px > highX) highX = px;
      if (py > highY) highY = py;
      if (pz > highZ) highZ = pz;
    }
  } else {
    for (const point of solid.points) {
      if (point.x < lowX) lowX = point.x;
      if (point.y < lowY) lowY = point.y;
      if (point.z < lowZ) lowZ = point.z;
      if (point.x > highX) highX = point.x;
      if (point.y > highY) highY = point.y;
      if (point.z > highZ) highZ = point.z;
    }
  }
  const mx: number = (lowX + highX) / 2;
  const my: number = (lowY + highY) / 2;
  const mz: number = (lowZ + highZ) / 2;
  let most: number = 0;
  if (solid.kind === "mesh") {
    const positions = solid.positions;
    for (let k: number = 0; k + 2 < positions.length; k += 3) {
      const dx: number = positions[k]! - mx;
      const dy: number = positions[k + 1]! - my;
      const dz: number = positions[k + 2]! - mz;
      const squared: number = dx * dx + dy * dy + dz * dz;
      if (squared > most) most = squared;
    }
  } else {
    for (const point of solid.points) {
      const dx: number = point.x - mx;
      const dy: number = point.y - my;
      const dz: number = point.z - mz;
      const squared: number = dx * dx + dy * dy + dz * dz;
      if (squared > most) most = squared;
    }
  }
  const qx: number = rotation.x;
  const qy: number = rotation.y;
  const qz: number = rotation.z;
  const qw: number = rotation.w;
  const s: number = 2 / (qx * qx + qy * qy + qz * qz + qw * qw);
  return [
    position.x + (1 - s * (qy * qy + qz * qz)) * mx + s * (qx * qy - qw * qz) * my + s * (qx * qz + qw * qy) * mz,
    position.y + s * (qx * qy + qw * qz) * mx + (1 - s * (qx * qx + qz * qz)) * my + s * (qy * qz - qw * qx) * mz,
    position.z + s * (qx * qz - qw * qy) * mx + s * (qy * qz + qw * qx) * my + (1 - s * (qx * qx + qy * qy)) * mz,
    Math.sqrt(most),
  ];
}
