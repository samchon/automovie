import type { IAutoMovieRenderDrawScene } from "@automovie/render";

/**
 * The events the inspector marks: those on the subject's clock, ordered by their
 * second and then by their id, so the order is the same however the subject
 * lists them.
 */
export function listInspectorEvents(
  events: readonly IAutoMovieRenderDrawScene.IEvent[],
  durationSeconds: number,
): IAutoMovieRenderDrawScene.IEvent[] {
  return events
    .filter(
      ({ seconds }: IAutoMovieRenderDrawScene.IEvent): boolean =>
        seconds >= 0 && seconds <= durationSeconds,
    )
    .sort(
      (
        a: IAutoMovieRenderDrawScene.IEvent,
        b: IAutoMovieRenderDrawScene.IEvent,
      ): number =>
        a.seconds - b.seconds || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}
