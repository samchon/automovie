/**
 * Measure the volume that closed triangles bound, and its middle.
 *
 * @param mesh Nine numbers for each triangle.
 * @returns Volume and the three coordinates of its middle.
 */
export function measureVolume(
  mesh: Float64Array,
): [number, number, number, number] {
  const [ox, oy, oz] = mesh;
  let [volume, x, y, z]: [number, number, number, number] = [0, 0, 0, 0];
  for (let at: number = 0; at < mesh.length; at += 9) {
    const [ax, ay, az]: [number, number, number] = [
      mesh[at] - ox,
      mesh[at + 1] - oy,
      mesh[at + 2] - oz,
    ];
    const [bx, by, bz]: [number, number, number] = [
      mesh[at + 3] - ox,
      mesh[at + 4] - oy,
      mesh[at + 5] - oz,
    ];
    const [cx, cy, cz]: [number, number, number] = [
      mesh[at + 6] - ox,
      mesh[at + 7] - oy,
      mesh[at + 8] - oz,
    ];
    const part: number = (ax * (by * cz -
      bz * cy) +
      ay * (bz * cx -
      bx * cz) +
      az * (bx * cy -
      by * cx)) /
      6;
    volume += part;
    x += (part * (ax + bx + cx)) / 4;
    y += (part * (ay + by + cy)) / 4;
    z += (part * (az + bz + cz)) / 4;
  }
  return volume === 0
    ? [0, ox, oy, oz]
    : [volume, ox + x / volume, oy + y / volume, oz + z / volume];
}
