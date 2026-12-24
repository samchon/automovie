import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";

import type { ILooseMatter } from "./ILooseMatter";

/** Some points of a part with their shares. */
interface IShared {
  readonly points: readonly number[];
  readonly weights: readonly number[];
}

/**
 * Find a place that is stated on the points of a rig on the mesh of its part as it is now.
 *
 * A cut through it leaves it on one side, by the same rule by which a site on the part is followed.
 *
 * @returns `null` when nothing there was left.
 */
export function followPoints({ declared, mesh }: Pick<ILooseMatter, "declared" | "mesh">, points: readonly number[], weights: readonly number[]): IShared | null {
  // Whatever parts makes a copy of a point.
  if (mesh.count === declared.rest.length / 3) return { points, weights };
  const [site] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
    declared, points.map((index, k) => ({ index, weight: weights[k] })), [{ points: mesh.count, from: { points: mesh.points, weights: mesh.weights }, cells: mesh.cells }]);
  if (!site) return null;
  const own: readonly number[] = [...site.weights.keys()].filter((at) => site.weights[at] > 0);
  return { points: own.map((at) => site.points[at]), weights: own.map((at) => site.weights[at]) };
}
