import type { ILooseClose } from "./ILooseClose";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWatch } from "./ILooseWatch";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";

/**
 * List what of sheets, volumes and cords may touch in a small step, by where both are nearest at its begin.
 *
 * Nothing goes through another part within a step, so the side on which both lie at its begin is the side of both
 * at its end too. Within a connected piece, neighbours nearer at rest than their thickness touch at that
 * distance. Separate pieces of the same sheet keep their full thickness.
 *
 * Most of what a list names is too far in this step. That is told by the distance alone, before anything else is read.
 *
 * @param way Metres that a point goes in the step at most.
 */
export function listClose(
  { one, meshes: { crosses }, sweep: { before }, from: { swept }, radii, glues }: IGiven,
  { corners, edges }: Pick<ILooseWatch, "corners" | "edges">,
  way: number,
): readonly ILooseClose[] {
  const { matters, owners, rest, meshes } = one;
  const { facets, edges: lines, components } = meshes!;
  const close: ILooseClose[] = [];
  /** Points that lie in each other since a cut parted them. */
  const rawLips = swept?.lips ?? [];
  const lips: ReadonlySet<string> | null =
    rawLips.length > 0
      ? new Set(rawLips.flatMap(([a, b]) => [`${a}/${b}`, `${b}/${a}`]))
      : null;
  const stuck: ReadonlySet<string> | null =
    glues.some(({ solid }) => solid < 0)
      ? new Set(
          glues.flatMap(({ point, solid, points }) =>
            solid < 0
              ? [`${point}/${[...points].sort((a, b) => a - b).join()}`]
              : [],
          ),
        )
      : null;
  function add(
    points: readonly number[],
    shares: readonly number[],
    own: number,
  ): void {
    if (lips !== null) {
      for (let i: number = 0; i < own; ++i)
        for (let j: number = own; j < points.length; ++j)
          if (lips.has(`${points[i]!}/${points[j]!}`)) return;
    }
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    let need: number = 0;
    for (let k: number = 0; k < points.length; ++k) {
      const pt: number = points[k]!;
      const sh: number = shares[k]!;
      const p3: number = 3 * pt;
      x += sh * before[p3]!;
      y += sh * before[p3 + 1]!;
      z += sh * before[p3 + 2]!;
      need += Math.abs(sh) * radii[pt]!;
    }
    const gap: number = Math.sqrt(x * x + y * y + z * z);
    // Where both cross already no side is known, and they go through each other until they are apart.
    if (!(gap > 0) || gap > need + 2 * way) return;
    const a: number = owners[points[0]!]!;
    const b: number = owners[points[own]!]!;
    if (a === b && components[points[0]!] === components[points[own]!]) {
      let u: number = 0;
      let v: number = 0;
      let w: number = 0;
      for (let k: number = 0; k < points.length; ++k) {
        const sh: number = shares[k]!;
        const p3: number = 3 * points[k]!;
        u += sh * rest[p3]!;
        v += sh * rest[p3 + 1]!;
        w += sh * rest[p3 + 2]!;
      }
      need = Math.min(need, Math.sqrt(u * u + v * v + w * w));
    }
    const cross: ILooseCross = crosses.get(
      Math.min(a, b) * matters.length + Math.max(a, b),
    )!;
    const { still } = cross.rule;
    close.push({
      points,
      shares,
      own,
      gap,
      need,
      up: [x / gap, y / gap, z / gap],
      still: still === null || a === b
        ? null
        : a < b
          ? still
          : still === 0
            ? 1
            : 0,
      cross,
    });
  }
  const weights: Float64Array = new Float64Array(3);
  for (let at: number = 0; at < corners.length; at += 2) {
    const point: number = corners[at]!;
    const facet: number = corners[at + 1]!;
    const a: number = facets[3 * facet]!;
    const b: number = facets[3 * facet + 1]!;
    const c: number = facets[3 * facet + 2]!;
    const reach: number = radii[point]! + Math.max(radii[a]!, radii[b]!, radii[c]!) + 2 * way;
    if (!(nearestOnFacet(before, point, facets, facet, weights) <= reach * reach))
      continue;
    if (
      stuck !== null &&
      stuck.has(`${point}/${[a, b, c].sort((p, q) => p - q).join()}`)
    )
      continue;
    add([point, a, b, c], [1, -weights[0]!, -weights[1]!, -weights[2]!], 1);
  }
  for (let at: number = 0; at < edges.length; at += 2) {
    const a: number = lines[2 * edges[at]];
    const b: number = lines[2 * edges[at] + 1];
    const c: number = lines[2 * edges[at + 1]];
    const d: number = lines[2 * edges[at + 1] + 1];
    const reach: number = Math.max(radii[a], radii[b]) + Math.max(radii[c], radii[d]) + 2 * way;
    // An edge without a length has no distance here. Its ends count as points.
    if (!(nearestShares(before, a, b, c, d, weights) <= reach * reach)) continue;
    const [first, second] = weights;
    add([a, b, c, d], [1 - first, first, second - 1, -second], 2);
  }
  return close;
}

/** What of a small step this asks. */
interface IGiven extends Pick<ILooseRun, "one" | "meshes" | "radii"> {
  readonly glues: readonly ILooseGlue[];
  readonly sweep: Pick<ILooseSweep, "before">;
  readonly from: Pick<ILooseState, "swept">;
}
