import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { seekViewerTransport } from "./seekViewerTransport";

describe("seekViewerTransport", (): void => {
  /** A transport's timing state and public fields. */
  interface IDriven {
    state: IViewerTransportState;
    transport: IViewerTransportView;
  }

  /** A playing transport over [1, 4] whose producer records or refuses. */
  function drive(place: (seconds: number) => void): IDriven {
    return {
      state: {
        options: { place, available: { start: 1, end: 4 }, frameRate: { numerator: 10, denominator: 1 } },
        rate: 1,
        wall: 0,
        origin: 1,
        generation: 0,
      },
      transport: {
        seconds: 2,
        playing: true,
        sound: true,
        error: "earlier refusal",
        interval: { start: 1, end: 4 },
        available: { start: 1, end: 4 },
      },
    };
  }

  test("pauses, places the second and commits it, inclusive of both range ends", (): void => {
    for (const seconds of [1, 2.5, 4]) {
      const placed: number[] = [];
      const { state, transport } = drive((at: number): void => {
        placed.push(at);
      });
      seekViewerTransport(state, transport, seconds);
      assert.deepEqual(placed, [seconds]);
      assert.equal(transport.seconds, seconds);
      assert.equal(transport.playing, false);
      assert.equal(transport.error, null);
      assert.equal(state.generation, 1);
    }
  });

  test("refuses a second outside the available range before pausing or placing", (): void => {
    for (const seconds of [0.9, 4.1]) {
      const placed: number[] = [];
      const { state, transport } = drive((at: number): void => {
        placed.push(at);
      });
      assert.throws(
        (): void => seekViewerTransport(state, transport, seconds),
        /Seek must remain inside \[1,4\]/u,
      );
      assert.deepEqual(placed, []);
      assert.equal(transport.playing, true);
      assert.equal(transport.seconds, 2);
    }
  });

  test("keeps the displayed second and records a producer refusal", (): void => {
    const { state, transport } = drive((): void => {
      throw new Error("unplaceable");
    });
    assert.throws((): void => seekViewerTransport(state, transport, 3), /unplaceable/u);
    assert.equal(transport.seconds, 2);
    assert.equal(transport.error, "unplaceable");
    assert.equal(transport.playing, false);
  });
});
