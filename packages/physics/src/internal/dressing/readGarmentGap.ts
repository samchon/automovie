import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/**
 * Read how far the nearest cloth lies from a point on a triangle of skin, straight out of it.
 *
 * @param face Corners of the triangle, metres.
 * @param layers Eligible garments in dressing order. Each triangle keeps its original
 *   ordinal even when the hierarchy visits triangles in a different order.
 * @param bridge Reach of a possible bridge across a hollow, in metres. Only the outward ray
 *   can meet a bridge beyond the usual reporting distance.
 * @param weights Barycentric location of an uncovered sample. Defaults to the middle.
 * @returns Metres, negative inside of the skin, or `null` where no cloth lies over the point.
 */
export function readGarmentGap(
  face: readonly number[],
  layers: readonly IAutoMovieMeshQueryHierarchy<IPanel>[],
  bridge: number = 0,
  weights?: readonly [number, number, number],
): IHit {
  const [[a, b, c], [d, e, f]]: number[][] = [
    side(face, 3),
    side(face, 6),
  ] as [number[], number[]];
  const way: number[] = [
    b! * f! - c! * e!,
    c! * d! - a! * f!,
    a! * e! - b! * d!,
  ];
  const long: number = Math.sqrt(
    way[0]! * way[0]! + way[1]! * way[1]! + way[2]! * way[2]!,
  );
  const [x, y, z]: number[] = way.map((value) => value / long);
  const at: [number, number, number] = [
    location(face, 0, weights),
    location(face, 1, weights),
    location(face, 2, weights),
  ];
  const outward: number = Math.max(FAR, bridge);
  let gap: number | null = null;
  let panel: IHit["panel"];
  let index: number = -1;
  for (const [i, layer] of layers.entries()) {
    // The first face wins a tie within a layer. A later layer must lie closer.
    let first: number = -1;
    for (const candidate of faces(layer, at, outward)) {
      const { cloth, ordinal } = candidate;
      const [[ux, uy, uz], [vx, vy, vz]]: number[][] = [
        side(cloth, 3),
        side(cloth, 6),
      ] as [number[], number[]];
      // The way out meets the plane of the cloth inside of its triangle.
      const [px, py, pz]: number[] = [
        y! * vz! - z! * vy!,
        z! * vx! - x! * vz!,
        x! * vy! - y! * vx!,
      ];
      const turn: number = ux! * px! + uy! * py! + uz! * pz!;
      if (turn === 0) continue;
      const [sx, sy, sz]: number[] = at.map((value, k) => value - cloth[k]!);
      const u: number = (sx! * px! + sy! * py! + sz! * pz!) / turn;
      if (u < 0 || u > 1) continue;
      const [qx, qy, qz]: number[] = [
        sy! * uz! - sz! * uy!,
        sz! * ux! - sx! * uz!,
        sx! * uy! - sy! * ux!,
      ];
      const v: number = (x! * qx! + y! * qy! + z! * qz!) / turn;
      if (v < 0 || u + v > 1) continue;
      const met: number = (vx! * qx! + vy! * qy! + vz! * qz!) / turn;
      const away: number = Math.abs(met);
      if (
        met >= -FAR && met <= outward &&
        (gap === null ||
        away < Math.abs(gap) ||
        (away === Math.abs(gap) &&
        ordinal < first))
      ) {
        gap = met;
        first = ordinal;
        panel = candidate;
        index = i;
      }
    }
  }
  return { at, gap, panel, layer: index };
}

interface IPanel extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly cloth: readonly number[];
  readonly ordinal: number;
}

/** A hit within the reporting distance is within that distance on every
 * axis. Keep the box closed on both sides, including for inward hits. */
function* faces(
  root: IAutoMovieMeshQueryHierarchy<IPanel>,
  at: readonly number[],
  radius: number,
): Iterable<IPanel> {
  function nearby({ low, high }: Pick<IPanel, "low" | "high">): boolean {
    for (let axis = 0; axis < 3; ++axis) {
      // Form the endpoints before comparing. Subtracting translated
      // coordinates can round an exact boundary hit beyond the radius.
      const centre = at[axis]!;
      if (low[axis]! > centre + radius || high[axis]! < centre - radius)
        return false;
    }
    return true;
  }
  const pending = [root];
  while (pending.length) {
    const node = pending.pop()!;
    if (!nearby(node)) continue;
    if (node.type === "branch") pending.push(node.left, node.right);
    else for (const panel of node.triangles)
      if (nearby(panel)) yield panel;
  }
}

interface IHit {
  readonly at: readonly [number, number, number];
  readonly gap: number | null;
  readonly panel?: { readonly cloth: readonly number[]; readonly ordinal: number };
  readonly layer: number;
}

/** Own: search 50 mm on either side unless the garment can bridge a deeper hollow. */
const FAR: number = 0.05;

function side(face: readonly number[], corner: 3 | 6): number[] {
  return [0, 1, 2].map((k) => face[corner + k]! - face[k]!);
}

function location(
  face: readonly number[], axis: number, weights: readonly [number, number, number] | undefined,
): number {
  if (weights)
    return weights[0] * face[axis]! + weights[1] * face[3 + axis]! + weights[2] * face[6 + axis]!;
  return (face[axis]! + face[3 + axis]! + face[6 + axis]!) / 3;
}
