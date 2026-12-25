import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

/**
 * What a request asks a capture for that the page does not draw beside its
 * pictures, each in words. Seconds at an even rate are not among them, since the
 * playhead plays through them.
 */
export function listUndrawnInspectorParts(
  request: Pick<
    IAutoMovieCapturePlanRequest,
    "sampling" | "events" | "sweep" | "stages" | "compare"
  >,
): string[] {
  const { sampling, events, sweep, stages, compare }: typeof request = request;
  return [
    ...(sampling.kind === "at" && sampling.seconds.length > 1
      ? [`${sampling.seconds.length} seconds`]
      : []),
    ...(sampling.kind === "movement"
      ? ["the frames chosen by their movement"]
      : []),
    ...(events.length === 0
      ? []
      : [`the frames around ${events.length} event${events.length === 1 ? "" : "s"}`]),
    ...(sweep === null ? [] : [`each unit of ${sweep} alone`]),
    ...(stages === undefined ? [] : ["the stages of the build-up"]),
    ...(compare === null ? [] : [`a comparison with round ${compare}`]),
  ];
}
