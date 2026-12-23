import type { IAutoMovieRecoveryTrackPair } from "@automovie/interface";

import { createRecoverySceneNumericalFixture } from "./createRecoverySceneNumericalFixture";

/**
 * The visibility chain with chosen views in a chosen order. A view that is
 * named twice is a second picture from the same place. Views of different
 * groups show different objects, so no feature of one matches the other.
 *
 * @param choice Group and view of the chain, for each view of the result.
 */
export function arrangeRecoverySceneFixture(
  choice: readonly (readonly [group: number, view: number])[],
): ReturnType<typeof createRecoverySceneNumericalFixture> {
  const base: ReturnType<typeof createRecoverySceneNumericalFixture> = createRecoverySceneNumericalFixture();
  function match(from: number, to: number): IAutoMovieRecoveryTrackPair["forward"] {
    const [group, first] = choice[from]!,
      [other, second] = choice[to]!;
    if (group !== other) return [];
    return base.identities[first]!.flatMap((identity: number, firstIndex: number): IAutoMovieRecoveryTrackPair["forward"] => {
      const secondIndex: number = base.identities[second]!.indexOf(identity);
      return secondIndex < 0
        ? []
        : [
            {
              firstIndex,
              secondIndex,
              first: [...base.features[first]!.points[firstIndex]!.point],
              second: [...base.features[second]!.points[secondIndex]!.point],
              squaredDescriptorDistance: 0,
              descriptorDistanceRatio: 0,
            },
          ];
    });
  }
  const pairs: IAutoMovieRecoveryTrackPair[] = choice.flatMap((_: unknown, first: number): IAutoMovieRecoveryTrackPair[] =>
    choice.flatMap((__: unknown, second: number): IAutoMovieRecoveryTrackPair[] =>
      first < second ? [{ first, second, forward: match(first, second), reverse: match(second, first) }] : [],
    ),
  );
  return {
    ...base,
    input: {
      ...base.input,
      // The place in the choice does not enter the name of a single picture.
      views: choice.map(([group, view]: readonly [number, number], at: number) => ({
        ...base.input.views[view]!,
        id: [group, view, choice.findIndex(([g, v]: readonly [number, number]): boolean => g === group && v === view) === at ? "" : at].join("-"),
      })),
      budget: { ...base.input.budget, maxViews: choice.length, maxPixels: 640 * 480 * choice.length, maxTracks: 200, maxObservations: 600 },
    },
    poses: choice.map(([, view]: readonly [number, number]) => base.poses[view]!),
    identities: choice.map(([, view]: readonly [number, number]) => base.identities[view]!),
    features: choice.map(([, view]: readonly [number, number]) => base.features[view]!),
    pairs,
  };
}
