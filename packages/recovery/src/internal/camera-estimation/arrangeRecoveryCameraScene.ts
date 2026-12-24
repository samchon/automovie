import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";

/**
 * Put the views of a scene and everything indexed by them into another order.
 *
 * @param order Old index of each new view.
 */
export function arrangeRecoveryCameraScene(
  input: IAutoMovieRecoveryCameraSceneInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  order: readonly number[],
): {
  input: IAutoMovieRecoveryCameraSceneInput;
  features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[];
  charts: IAutoMovieRecoveryCameraChartCreation.IResult[];
  pairs: IAutoMovieRecoveryTrackPair[];
} {
  function arrange<Item>(items: readonly Item[]): Item[] {
    return order.map((from: number): Item => items[from]!);
  }
  const place: Map<number, number> = new Map(
    order.map((from: number, to: number): [number, number] => [from, to]),
  );
  return {
    input: {
      ...input,
      views: arrange(input.views),
      ...(input.seedViews === undefined
        ? {}
        : { seedViews: [place.get(input.seedViews[0])!, place.get(input.seedViews[1])!] }),
    },
    features: arrange(features),
    charts: arrange(charts),
    pairs: pairs
      .map((pair: IAutoMovieRecoveryTrackPair): IAutoMovieRecoveryTrackPair => {
        const first: number = place.get(pair.first)!,
          second: number = place.get(pair.second)!;
        return first < second
          ? { ...pair, first, second }
          : { first: second, second: first, forward: pair.reverse, reverse: pair.forward };
      })
      .sort(
        (
          one: IAutoMovieRecoveryTrackPair,
          other: IAutoMovieRecoveryTrackPair,
        ): number =>
          one.first - other.first || one.second - other.second,
      ),
  };
}
