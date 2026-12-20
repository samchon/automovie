import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { setViewerTransportSpeed } from "./setViewerTransportSpeed";

describe("setViewerTransportSpeed", (): void => {
  function stateOf(speeds?: readonly number[]): IViewerTransportState {
    return {
      options: {
        place: (): void => {},
        available: { start: 0, end: 4 },
        frameRate: { numerator: 10, denominator: 1 },
        ...(speeds === undefined ? {} : { speeds }),
      },
      rate: 1,
      wall: 0,
      origin: 0,
      generation: 0,
    };
  }

  function playing(): IViewerTransportView {
    return {
      seconds: 1,
      playing: true,
      sound: true,
      error: null,
      interval: { start: 0, end: 4 },
      available: { start: 0, end: 4 },
    };
  }

  test("pauses and applies each default speed", (): void => {
    for (const speed of [0.25, 0.5, 1]) {
      const state: IViewerTransportState = stateOf();
      const transport: IViewerTransportView = playing();
      setViewerTransportSpeed(state, transport, speed);
      assert.equal(state.rate, speed);
      assert.equal(transport.playing, false);
    }
  });

  test("refuses a speed outside the supported list without pausing", (): void => {
    const refused: [readonly number[] | undefined, number][] = [
      [undefined, 2],
      [undefined, 0.75],
      [[2, 4], 1],
    ];
    for (const [speeds, speed] of refused) {
      const state: IViewerTransportState = stateOf(speeds);
      const transport: IViewerTransportView = playing();
      assert.throws(
        (): void => setViewerTransportSpeed(state, transport, speed),
        new RegExp(`Unsupported review speed ${speed}`, "u"),
      );
      assert.equal(state.rate, 1);
      assert.equal(transport.playing, true);
    }
  });

  test("applies a speed from a supplied list", (): void => {
    const state: IViewerTransportState = stateOf([2, 4]);
    setViewerTransportSpeed(state, playing(), 4);
    assert.equal(state.rate, 4);
  });
});
