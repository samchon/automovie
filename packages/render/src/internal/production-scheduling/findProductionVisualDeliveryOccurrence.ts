import type { IAutoMovieFilmTimeline } from "@automovie/interface";

/** Name one timeline segment occurrence for visual delivery identity. */
export function findProductionVisualDeliveryOccurrence(
  segment: IAutoMovieFilmTimeline["segments"][number],
  index: number,
): string {
  return `occurrence:${index}:${segment.startFrame}-${segment.endFrame}:${segment.shot}`;
}
