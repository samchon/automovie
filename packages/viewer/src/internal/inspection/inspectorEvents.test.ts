import type { IAutoMovieActionEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { groupInspectorEvents } from "./groupInspectorEvents";
import { readInspectorEventTime } from "./readInspectorEventTime";
import { stepInspectorEvent } from "./stepInspectorEvent";

function event(seconds: number, name: string, performer: string = "a"): IAutoMovieActionEvent {
  return { seconds, performer, action: "pickUp", name };
}

describe("inspector events", (): void => {
  test("labels each event and gathers those too close for a tick of their own", (): void => {
    const events: IAutoMovieActionEvent[] = [
      event(1, "reach"),
      event(1.05, "touch", "b"),
      event(1.1, "gripClosed"),
      event(1.234567, "lifted"),
    ];
    assert.deepEqual(groupInspectorEvents(events, 0.1), [
      { seconds: 1, labels: ["a pickUp reach at 1 s", "b pickUp touch at 1.05 s"] },
      { seconds: 1.1, labels: ["a pickUp gripClosed at 1.1 s"] },
      { seconds: 1.234567, labels: ["a pickUp lifted at 1.234567 s"] },
    ]);
    assert.equal(groupInspectorEvents(events, 0).length, 4);
    assert.deepEqual(groupInspectorEvents([], 0.1), []);
  });

  test("shows an event at its nearest frame, from the first to the exact end", (): void => {
    // 5.6 s at 12 fps ends between two regular frames.
    assert.equal(readInspectorEventTime(0.03, 5.6, 12), 0);
    assert.equal(readInspectorEventTime(0.05, 5.6, 12), 1 / 12);
    assert.equal(readInspectorEventTime(1.06, 5.6, 12), 13 / 12);
    assert.equal(readInspectorEventTime(5.6, 5.6, 12), 5.6);
    assert.equal(readInspectorEventTime(1.06, 5.6, null), 1.06);
  });

  test("steps to the previous and the next event and stops at either end", (): void => {
    // The middle two share the frame at 1 s.
    const events: IAutoMovieActionEvent[] = [event(0, "start"), event(1, "a"), event(1.01, "b"), event(2, "end")];
    const step = (direction: -1 | 1, seconds: number, fps: number | null = 10): number | null =>
      stepInspectorEvent({ events, direction, seconds, durationSeconds: 2, fps });
    assert.equal(step(1, 0), 1);
    assert.equal(step(1, 0.5), 1);
    assert.equal(step(1, 1), 2);
    assert.equal(step(1, 2), null);
    assert.equal(step(-1, 2), 1);
    assert.equal(step(-1, 1.5), 1);
    assert.equal(step(-1, 1), 0);
    assert.equal(step(-1, 0), null);
    // Without a frame grid the two stand apart, and equal seconds still count once.
    assert.equal(step(1, 1, null), 1.01);
    events.push(event(1.01, "c"));
    assert.equal(step(1, 1.01, null), 2);
    assert.equal(stepInspectorEvent({ events: [], direction: 1, seconds: 0, durationSeconds: 2, fps: 10 }), null);
  });
});
