import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseVolume } from "./ILooseVolume";
import { weighCell } from "./weighCell";
import { wrapVolume } from "./wrapVolume";

/**
 * Lead a line that states no way through a volume: square to the surface nearest to its middle, and
 * through all of the matter.
 *
 * @returns The line, moved to where the matter begins, with the way up to where it ends.
 */
export function faceInto(
  volume: ILooseVolume,
  { path }: Pick<AutoMoviePhysicsLooseSimulation.ICut, "path">,
): { readonly path: Float64Array; readonly into: IAutoMovieVector3 } {
  const { rest } = volume;
  const last: number = path.length / 3 - 1;
  const [low, high]: readonly number[] = [
    Math.floor(last / 2),
    Math.ceil(last / 2),
  ];
  const middle: readonly number[] = [0, 1, 2].map(
    (axis) => (path[3 * low + axis] + path[3 * high + axis]) / 2,
  );
  let best: { readonly apart: number; readonly normal: readonly number[] } = {
    apart: Infinity,
    normal: [0, 0, 1],
  };
  for (const corners of wrapVolume(volume)) {
    const [a, b, c]: readonly (readonly number[])[] = corners.map((point) => [
      rest[3 * point],
      rest[3 * point + 1],
      rest[3 * point + 2],
    ]);
    const [u, v]: readonly (readonly number[])[] = [b, c].map((to) =>
      to.map((value, axis) => value - a[axis]),
    );
    const normal: readonly number[] = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const size: number = Math.sqrt(dot(normal, normal));
    if (!(size > 0)) continue;
    // Beside the triangle its nearest corner or side stands for it.
    const weights: readonly number[] = weighCell(rest, corners, middle).map(
      (weight) => Math.max(0, weight),
    );
    const whole: number = weights[0] + weights[1] + weights[2];
    const off: readonly number[] = middle.map(
      (value, axis) =>
        value - (weights[0] * a[axis] + weights[1] * b[axis] + weights[2] * c[axis]) / whole,
    );
    const apart: number = dot(off, off);
    if (apart < best.apart)
      best = { apart, normal: normal.map((value) => value / size) };
  }

  const { normal } = best;
  function heightOf(values: Float64Array, at: number): number {
    return dot([values[at], values[at + 1], values[at + 2]], normal);
  }
  let [top, bottom]: [number, number] = [-Infinity, Infinity];
  for (let at: number = 0; at < rest.length; at += 3) {
    const height: number = heightOf(rest, at);
    top = Math.max(top, height);
    bottom = Math.min(bottom, height);
  }
  const deep: number = bottom - top;
  return {
    path: path.map(
      (value, k) => value + (top - heightOf(path, k - (k % 3))) * normal[k % 3],
    ),
    into: { x: deep * normal[0], y: deep * normal[1], z: deep * normal[2] },
  };
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
