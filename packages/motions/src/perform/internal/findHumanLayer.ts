import type {
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

/*
 * The declared layer an anchor names, once it is listed; none otherwise.
 */
export function findHumanLayer(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "layered">,
  anchor: string,
): IAutoMovieMotionHumanPerformanceState.ILayerState | undefined {
  return self.layered
    .flatMap(
      ({
        layers,
      }: IAutoMovieMotionHumanPerformanceState.ILayersOf): readonly IAutoMovieMotionHumanPerformanceState.ILayerState[] =>
        layers,
    )
    .find(
      ({
        source,
        cues,
      }: IAutoMovieMotionHumanPerformanceState.ILayerState): boolean =>
        source.type !== "wholeFilm" &&
        source.anchor === anchor &&
        cues !== undefined,
    );
}
