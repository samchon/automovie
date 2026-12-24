import type { IAutoMovieModelPart } from "@automovie/interface";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "./IPlayedModel";
import { playedRadii } from "./playedRadii";

/**
 * Divide one bound on the drawn model between the channels of its motion.
 *
 * The error of a turning frame moves a point by at most that angle times the
 * distance to it, and the errors of a chain add up. The sum of these distances
 * over the longest chain is the reach. A quarter of the bound goes to the
 * translations of the chain and the rest to its turns, so no point of the model
 * is farther than the bound from the source while every channel keeps its share.
 * A reach below one metre counts as one, since a small prop is seen beside the
 * hand and the table that hold it.
 *
 * @param bound Largest distance in metres of any point from the source.
 * @todo Waits for `exchange` to take one bound on the skin in the request and to
 *   place the keys by it. Then the request states the bound and this goes.
 */
export function playedAccuracy(
  played: IPlayedModel,
  bound: number,
): modelExport.IMeasuredClip["accuracy"] {
  const { model }: IPlayedModel = played;
  const radii: ReadonlyMap<string, number> = playedRadii(model);
  const { joints, parts }: IPlayedModel.IFrame = played.read(0);
  const chains: number[] = [];
  if (joints !== undefined) {
    const edges: Map<string, number[]> = new Map();
    for (const { bone, parent, rest } of model.skeleton!.bones) {
      const lengths: number[] = [
        ...(parent === null ? [] : edges.get(parent)!),
        Math.hypot(rest.translation.x, rest.translation.y, rest.translation.z),
      ];
      edges.set(bone, lengths);
      chains.push(lever([0, ...lengths], radii.get(bone) ?? 0));
    }
  } else
    chains.push(...model.parts.map((
      { id, transform }: IAutoMovieModelPart,
    ): number => {
      const { x, y, z } = transform?.translation ?? { x: 0, y: 0, z: 0 };
      const offset: number = Math.hypot(x, y, z);
      const radius: number = radii.get(id) ?? 0;
      return parts === undefined ? offset + radius : lever([0, offset], radius);
    }));
  return {
    position: bound / 4 / (parts === undefined ? 1 : 2),
    angle: (bound * 3) / 4 / chains.reduce((a: number, b: number): number => Math.max(a, b), 1),
  };
}

/** Sum the distances from each frame of a chain to the farthest point that its last one carries. */
function lever(lengths: readonly number[], radius: number): number {
  let distance: number = radius;
  let sum: number = 0;
  for (let i: number = lengths.length - 1; i >= 0; --i) {
    sum += distance;
    distance += lengths[i]!;
  }
  return sum;
}
