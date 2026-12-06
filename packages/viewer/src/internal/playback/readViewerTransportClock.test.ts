import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IViewerTransportState } from "./IViewerTransportState";
import { readViewerTransportClock } from "./readViewerTransportClock";

describe("readViewerTransportClock", (): void => {
  function stateOf(now?: () => number): IViewerTransportState {
    return {
      options: {
        place: (): void => {},
        available: { start: 0, end: 1 },
        fps: 10,
        ...(now === undefined ? {} : { now }),
      },
      rate: 1,
      wall: 0,
      origin: 0,
      generation: 0,
    };
  }

  test("reads an injected clock", (): void => {
    assert.equal(readViewerTransportClock(stateOf((): number => 1234.5)), 1234.5);
  });

  test("reads the performance clock without one", (): void => {
    const before: number = performance.now();
    const read: number = readViewerTransportClock(stateOf());
    const after: number = performance.now();
    assert.ok(before <= read && read <= after);
  });
});
