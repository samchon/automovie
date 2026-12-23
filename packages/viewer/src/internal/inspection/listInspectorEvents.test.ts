import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listInspectorEvents } from "./listInspectorEvents";

describe("listInspectorEvents", (): void => {
  const event = (seconds: number, id: string): IAutoMovieRenderDrawScene.IEvent => ({
    id,
    seconds,
    label: id,
  });
  const ids = (events: readonly IAutoMovieRenderDrawScene.IEvent[]): string[] =>
    listInspectorEvents(events, 2).map(({ id }): string => id);

  test("orders events by second and leaves out those off the subject's clock", (): void => {
    assert.deepEqual(
      ids([
        event(2, "end"),
        event(-0.5, "lead-in"),
        event(0, "start"),
        event(2.5, "late"),
        event(1, "middle"),
      ]),
      ["start", "middle", "end"],
    );
  });

  test("orders events of one second by id, however they are listed", (): void => {
    const [a, b, c]: IAutoMovieRenderDrawScene.IEvent[] = [
      event(1, "a"),
      event(1, "b"),
      event(1, "c"),
    ];
    assert.deepEqual(ids([c!, a!, b!]), ["a", "b", "c"]);
    assert.deepEqual(ids([b!, c!, a!]), ["a", "b", "c"]);
  });

  test("leaves the subject's own list as it was", (): void => {
    const events: IAutoMovieRenderDrawScene.IEvent[] = [event(1, "b"), event(0, "a")];
    listInspectorEvents(events, 2);
    assert.deepEqual(events.map(({ id }): string => id), ["b", "a"]);
  });
});
