import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { ILooseClose } from "./ILooseClose";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWatch } from "./ILooseWatch";
import { shareNearest } from "./shareNearest";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * List what of sheets, volumes and cords may touch in a small step, by where both are nearest at its begin.
 *
 * Nothing goes through another part within a step, so the side on which both lie at its begin is the side of both
 * at its end too. Parts of one matter that lie nearer to each other at rest than their thickness touch at that
 * distance.
 *
 * @param way Metres that a point goes in the step at most.
 */
export function listClose(
  { one, meshes: { crosses }, sweep: { before }, from: { swept }, radii, glues }: IGiven,
  { corners, edges }: Pick<ILooseWatch, "corners" | "edges">,
  way: number,
): readonly ILooseClose[] {
  const { matters, owners, rest, meshes } = one;
  const { facets, edges: lines } = meshes!;
  const close: ILooseClose[] = [];
  /** Points that lie in each other since a cut parted them. */
  const lips: ReadonlySet<string> = new Set(
    (swept?.lips ?? []).flatMap(([a, b]) => [`${a}/${b}`, `${b}/${a}`]),
  );
  const stuck: ReadonlySet<string> = new Set(
    glues.flatMap(({ point, solid, points }) => (solid < 0
      ? [`${point}/${[...points].sort((a, b) => a - b).join()}`]
      : [])),
  );
  function spanOf(
    places: Float64Array,
    points: readonly number[],
    shares: readonly number[],
  ): readonly [number, number, number] {
    const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
      points.reduce(
        (sum, point, k) => sum + shares[k] * places[3 * point + axis],
        0,
      ),
    );
    return [x, y, z];
  }
  function add(
    points: readonly number[],
    shares: readonly number[],
    own: number,
  ): void {
    if (
      lips.size > 0 &&
      points.slice(0, own).some((a) => points.slice(own).some((
      b,
    ) => lips.has(`${a}/${b}`)))
    )
      return;
    const [x, y, z] = spanOf(before, points, shares);
    const gap: number = Math.sqrt(x * x + y * y + z * z);
    let need: number = points.reduce(
      (sum, point, k) => sum + Math.abs(shares[k]) * radii[point],
      0,
    );
    // Where both cross already no side is known, and they go through each other until they are apart.
    if (!(gap > 0) || gap > need + 2 * way) return;
    const [a, b]: readonly [number, number] = [
      owners[points[0]],
      owners[points[own]],
    ];
    if (a === b) {
      const [u, v, w] = spanOf(rest, points, shares);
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
    const point: number = corners[at];
    const [a, b, c]: readonly number[] = Array.from(
      facets.subarray(3 * corners[at + 1], 3 * corners[at + 1] + 3),
    );
    if (
      stuck.size > 0 &&
      stuck.has(`${point}/${[a, b, c].sort((p, q) => p - q).join()}`)
    )
      continue;
    closestPointOnTriangle(
      before[3 * point],
      before[3 * point + 1],
      before[3 * point + 2],
      before[3 * a],
      before[3 * a + 1],
      before[3 * a + 2],
      before[3 * b],
      before[3 * b + 1],
      before[3 * b + 2],
      before[3 * c],
      before[3 * c + 1],
      before[3 * c + 2],
      weights,
    );
    add([point, a, b, c], [1, -weights[0], -weights[1], -weights[2]], 1);
  }
  for (let at: number = 0; at < edges.length; at += 2) {
    const [a, b, c, d]: readonly number[] = [
      lines[2 * edges[at]],
      lines[2 * edges[at] + 1],
      lines[2 * edges[at + 1]],
      lines[2 * edges[at + 1] + 1],
    ];
    const [p, q, r, s] = [a, b, c, d].map(
      (point): readonly [number, number, number] => [
        before[3 * point],
        before[3 * point + 1],
        before[3 * point + 2],
      ],
    );
    const [first, second] = shareNearest(p, q, r, s);
    if (Number.isFinite(first) && Number.isFinite(second))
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
