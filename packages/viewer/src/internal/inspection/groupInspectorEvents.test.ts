import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test, vi, type MockInstance } from "vitest";

import { groupInspectorEvents } from "./groupInspectorEvents";

describe("groupInspectorEvents", (): void => {
  const thunder: IAutoMovieRenderDrawScene.IEvent = {
    id: "thunder",
    seconds: 2,
    source: "storm/yard",
    label: "thunder",
  };
  const door: IAutoMovieRenderDrawScene.IEvent = {
    id: "door-shut",
    seconds: 3.5,
    source: "storm/yard",
    label: "The door slams",
  };
  const hoof: IAutoMovieRenderDrawScene.IEvent = {
    id: "left-fore",
    seconds: 4.0000004,
    label: "left-fore",
  };

  test("opens one format per nonempty timeline", (): void => {
    const opened: MockInstance = vi.spyOn(Intl, "NumberFormat");
    try {
      const counts: number[] = [];
      for (const size of [0, 8, 16]) {
        opened.mockClear();
        const ticks = groupInspectorEvents(Array.from({ length: size }, () => door), 0);
        assert.deepEqual(ticks.flatMap(({ labels }) => labels),
          Array.from({ length: size }, () => "The door slams (storm/yard) at 3.5 s"));
        counts.push(opened.mock.calls.length);
      }
      assert.deepEqual(counts, [0, 1, 1]);
    } finally {
      opened.mockRestore();
    }
  });

  test("gives events of any kind a tick each and says where and when each is", (): void => {
    assert.deepEqual(groupInspectorEvents([thunder, door, hoof], 0.1), [
      { seconds: 2, labels: ["thunder (storm/yard) at 2 s"] },
      { seconds: 3.5, labels: ["The door slams (storm/yard) at 3.5 s"] },
      { seconds: 4.0000004, labels: ["left-fore at 4 s"] },
    ]);
    assert.deepEqual(groupInspectorEvents([], 0.1), []);
    assert.deepEqual(
      groupInspectorEvents([{ ...hoof, seconds: 10 / 24 }], 0.1)[0]?.labels,
      ["left-fore at 0.416667 s"],
    );
  });

  test("shares a tick between events closer than its width to the first of them", (): void => {
    // A tick 6 px wide on a track of 600 px and 60 s stands for 0.6 s.
    const spacing: number = (6 * 60) / 600;
    const at = (seconds: number): IAutoMovieRenderDrawScene.IEvent => ({
      ...thunder,
      seconds,
    });
    assert.deepEqual(
      groupInspectorEvents([at(2), at(2.001)], spacing).map(
        ({ labels }): number => labels.length,
      ),
      [2],
    );
    // The second is too close to the first, the third far enough from the first.
    assert.deepEqual(
      groupInspectorEvents([at(0), at(0.5), at(1)], spacing).map(
        ({ seconds, labels }): number[] => [seconds, labels.length],
      ),
      [
        [0, 2],
        [1, 1],
      ],
    );
  });

  test("shares a tick between events at one second even before the track has a width", (): void => {
    assert.equal(groupInspectorEvents([thunder, { ...door, seconds: 2 }], 0).length, 1);
    assert.equal(groupInspectorEvents([thunder, door], 0).length, 2);
  });
});
