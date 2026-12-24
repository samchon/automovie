import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import { packTriangle } from "./packTriangle";

type ICore = AutoMovieGeometrySeparationOperations.ISeparationCore;

/** The triangles that were asked for, by the tree that has them. A tree never changes. */
const PACKED: WeakMap<Float64Array, Map<number, ICore>> = new WeakMap();

/**
 * Take one triangle of a tree as a convex solid. It is packed once, because a search asks for the same ones
 * again at every pose.
 *
 * @param at First number of its corners in the tree.
 */
export function surfaceTriangle(tree: Float64Array, at: number): ICore {
  const own: Map<number, ICore> = PACKED.get(tree) ?? new Map();
  if (own.size === 0) PACKED.set(tree, own);
  const core: ICore = own.get(at) ?? packTriangle(tree, at);
  own.set(at, core);
  return core;
}
