/**
 * Measure the volume that closed triangles bound, and its middle.
 *
 * @param mesh Three numbers per vertex, in triangle order unless indexed.
 * @param indices Three vertex indices per face, if present.
 * @param centre Whether the caller needs the first moment as well.
 * @returns Volume and the three coordinates of its middle.
 */
export function measureVolume(
  mesh: ArrayLike<number>,
  indices?: ArrayLike<number>,
  centre: boolean = true,
): [number, number, number, number] {
  const origin = indices ? 3 * indices[0]! : 0;
  const ox = mesh[origin]!;
  const oy = mesh[origin + 1]!;
  const oz = mesh[origin + 2]!;
  const count = indices ? indices.length : mesh.length / 3;
  let [volume, x, y, z]: [number, number, number, number] = [0, 0, 0, 0];
  for (let at: number = 0; at < count; at += 3) {
    const a = 3 * (indices ? indices[at]! : at);
    const b = 3 * (indices ? indices[at + 1]! : at + 1);
    const c = 3 * (indices ? indices[at + 2]! : at + 2);
    const ax = mesh[a]! - ox;
    const ay = mesh[a + 1]! - oy;
    const az = mesh[a + 2]! - oz;
    const bx = mesh[b]! - ox;
    const by = mesh[b + 1]! - oy;
    const bz = mesh[b + 2]! - oz;
    const cx = mesh[c]! - ox;
    const cy = mesh[c + 1]! - oy;
    const cz = mesh[c + 2]! - oz;
    const part: number = (ax * (by * cz -
      bz * cy) +
      ay * (bz * cx -
      bx * cz) +
      az * (bx * cy -
      by * cx)) /
      6;
    volume += part;
    if (!centre) continue;
    x += (part * (ax + bx + cx)) / 4;
    y += (part * (ay + by + cy)) / 4;
    z += (part * (az + bz + cz)) / 4;
  }
  if (!centre) return [volume, 0, 0, 0];
  return volume === 0
    ? [0, ox, oy, oz]
    : [volume, ox + x / volume, oy + y / volume, oz + z / volume];
}
