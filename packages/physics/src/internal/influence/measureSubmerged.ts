import type { IFlowSolid } from "./IFlowSolid";
import type { ISubmerged } from "./ISubmerged";

/**
 * Measure what of a solid lies below a plane.
 *
 * Each triangle is cut at the plane and joined to a point that lies on it. The lid of the
 * cut lies in a plane with that point, so it adds no volume and needs no triangles. This
 * holds for every closed surface, whether it is convex or hollow. A sphere is a cap.
 *
 * @param normal Unit normal of the plane, up, in the axes of the link.
 * @param height Height of the origin of the link above the plane, metres.
 */
export function measureSubmerged(
  { mesh, middle, reach, volume: whole, centre }: IFlowSolid,
  normal: readonly [number, number, number],
  height: number,
): ISubmerged {
  const [nx, ny, nz] = normal;
  const over: number = height +
    nx * middle[0] +
    ny * middle[1] +
    nz * middle[2];
  const foot: [number, number, number] = [
    middle[0] - over * nx,
    middle[1] - over * ny,
    middle[2] - over * nz,
  ];
  if (whole === 0 || over >= reach)
    return { volume: 0, centre: foot, area: 0, middle: foot };
  if (over <= -reach) return { volume: whole, centre, area: 0, middle: foot };
  if (!mesh) {
    const cap: number = reach - over;
    const down: number = (3 * (2 * reach - cap) ** 2) / (4 * (3 * reach - cap));
    return {
      volume: (Math.PI * cap * cap * (3 * reach - cap)) / 3,
      centre: [
        middle[0] - down * nx,
        middle[1] - down * ny,
        middle[2] - down * nz,
      ],
      area: Math.PI * (reach * reach - over * over),
      middle: foot,
    };
  }

  const [ox, oy, oz] = foot;
  const part: Float64Array = new Float64Array(12);
  let [volume, x, y, z]: [number, number, number, number] = [0, 0, 0, 0];
  let [area, ax, ay, az]: [number, number, number, number] = [0, 0, 0, 0];
  for (let at: number = 0; at < mesh.length; at += 9) {
    let count: number = 0;
    let [leave, enter]: [number, number] = [-1, -1];
    for (let corner: number = 0; corner < 3; ++corner) {
      const [p, q]: [number, number] = [
        at + 3 * corner,
        at + 3 * ((corner + 1) % 3),
      ];
      const [px, py, pz]: [number, number, number] = [
        mesh[p] - ox,
        mesh[p + 1] - oy,
        mesh[p + 2] - oz,
      ];
      const [qx, qy, qz]: [number, number, number] = [
        mesh[q] - ox,
        mesh[q + 1] - oy,
        mesh[q + 2] - oz,
      ];
      const from: number = nx * px + ny * py + nz * pz;
      const to: number = nx * qx + ny * qy + nz * qz;
      if (from <= 0) part.set([px, py, pz], 3 * count++);
      if (from <= 0 === to <= 0) continue;
      const share: number = from / (from - to);
      if (from <= 0) leave = count;
      else enter = count;
      part.set(
        [px + share * (qx - px), py + share * (qy - py), pz + share * (qz - pz)],
        3 * count++,
      );
    }
    for (let k: number = 6; k < 3 * count; k += 3) {
      const [bx, by, bz]: [number, number, number] = [
        part[k - 3],
        part[k - 2],
        part[k - 1],
      ];
      const [cx, cy, cz]: [number, number, number] = [
        part[k],
        part[k + 1],
        part[k + 2],
      ];
      const piece: number = (part[0] * (by * cz -
        bz * cy) +
        part[1] * (bz * cx -
        bx * cz) +
        part[2] * (bx * cy -
        by * cx)) /
        6;
      volume += piece;
      x += (piece * (part[0] + bx + cx)) / 4;
      y += (piece * (part[1] + by + cy)) / 4;
      z += (piece * (part[2] + bz + cz)) / 4;
    }
    if (leave < 0) continue;
    // The edge of the cut runs from where the triangle leaves the lower side to where it
    // comes back. Seen from above, the lid lies on the other side of it.
    const [bx, by, bz]: [number, number, number] = [
      part[3 * enter],
      part[3 * enter + 1],
      part[3 * enter + 2],
    ];
    const [cx, cy, cz]: [number, number, number] = [
      part[3 * leave],
      part[3 * leave + 1],
      part[3 * leave + 2],
    ];
    const piece: number = (nx * (by * cz -
      bz * cy) +
      ny * (bz * cx -
      bx * cz) +
      nz * (bx * cy -
      by * cx)) /
      2;
    area += piece;
    ax += (piece * (bx + cx)) / 3;
    ay += (piece * (by + cy)) / 3;
    az += (piece * (bz + cz)) / 3;
  }
  return {
    volume: Math.max(0, volume),
    centre: volume > 0
      ? [ox + x / volume, oy + y / volume, oz + z / volume]
      : foot,
    area: Math.max(0, area),
    middle: area > 0 ? [ox + ax / area, oy + ay / area, oz + az / area] : foot,
  };
}
