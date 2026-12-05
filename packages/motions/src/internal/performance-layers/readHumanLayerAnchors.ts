import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** List declared layer anchors in order, optionally restricted to those already placed. */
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
