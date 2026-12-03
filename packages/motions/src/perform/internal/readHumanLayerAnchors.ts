import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/*
 * The anchors of the declared layers listed so far, in declaration order; of
 * those with instants alone when only they are asked for.
 */
export function readHumanLayerAnchors(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "layered">,
  placed: boolean = false,
): string[] {
  return self.layered.flatMap(
    ({ layers }: IAutoMovieMotionHumanPerformanceState.ILayersOf): string[] =>
      layers.flatMap(
        ({
          source,
          cues,
        }: IAutoMovieMotionHumanPerformanceState.ILayerState): string[] =>
          source.type === "wholeFilm" ||
          source.anchor === undefined ||
          cues === undefined ||
          (placed && cues.length === 0)
            ? []
            : [source.anchor],
      ),
  );
}
