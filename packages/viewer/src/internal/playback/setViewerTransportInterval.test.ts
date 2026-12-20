import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { setViewerTransportInterval } from "./setViewerTransportInterval";

describe("setViewerTransportInterval", (): void => {
  /** A transport's timing state, public fields and producer record. */
  interface IDriven {
    state: IViewerTransportState;
    transport: IViewerTransportView;
    placed: number[];
  }

  /** A playing transport at 3 s over [0, 4], reviewing all of it. */
  function drive(): IDriven {
    const placed: number[] = [];
    return {
      placed,
      state: {
        options: {
          place: (seconds: number): void => {
            placed.push(seconds);
          },
          available: { start: 0, end: 4 },
          frameRate: { numerator: 10, denominator: 1 },
        },
        rate: 1,
        wall: 0,
        origin: 0,
        generation: 0,
      },
      transport: {
        seconds: 3,
        playing: true,
        sound: true,
        error: null,
        interval: { start: 0, end: 4 },
        available: { start: 0, end: 4 },
      },
    };
  }

  test("places the start, pauses and commits the bounds, up to the range ends", (): void => {
    const accepted: [number, number][] = [
      [1, 2],
      [0, 4],
    ];
    for (const [start, end] of accepted) {
      const { state, transport, placed } = drive();
      setViewerTransportInterval(state, transport, start, end);
      assert.deepEqual(placed, [start]);
      assert.equal(transport.seconds, start);
      assert.equal(transport.playing, false);
      assert.deepEqual(transport.interval, { start, end });
    }
  });

  test("refuses bounds outside the range or ending at or before their start", (): void => {
    const refused: [number, number][] = [
      [-0.5, 2],
      [1, 4.5],
      [2, 2],
      [3, 1],
    ];
    for (const [start, end] of refused) {
      const { state, transport, placed } = drive();
      assert.throws(
        (): void => setViewerTransportInterval(state, transport, start, end),
        /Review interval must remain inside \[0,4\]/u,
      );
      assert.deepEqual(placed, []);
      assert.deepEqual(transport.interval, { start: 0, end: 4 });
      assert.equal(transport.playing, true);
    }
  });
});
