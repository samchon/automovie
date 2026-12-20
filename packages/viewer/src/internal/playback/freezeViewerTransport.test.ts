import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { freezeViewerTransport } from "./freezeViewerTransport";

describe("freezeViewerTransport", (): void => {
  /** A transport's timing state and public fields. */
  interface IDriven {
    state: IViewerTransportState;
    transport: IViewerTransportView;
  }

  /** A transport at 1.5 s over [0, 4], playing or paused. */
  function drive(playing: boolean): IDriven {
    return {
      state: {
        options: {
          place: (): void => {},
          available: { start: 0, end: 4 },
          frameRate: { numerator: 10, denominator: 1 },
          now: (): number => 0,
        },
        rate: 1,
        wall: 0,
        origin: 0,
        generation: 0,
      },
      transport: {
        seconds: 1.5,
        playing,
        sound: true,
        error: null,
        interval: { start: 0, end: 4 },
        available: { start: 0, end: 4 },
      },
    };
  }

  test("pauses a playing clock and resumes it at the held second on release", async (): Promise<void> => {
    const { state, transport } = drive(true);
    const release: (resume: boolean) => void = freezeViewerTransport(state, transport);
    assert.equal(transport.playing, false);
    release(true);
    await Promise.resolve();
    assert.equal(transport.playing, true);
    assert.equal(transport.seconds, 1.5);
  });

  test("never starts a clock that was paused when the frame was held", async (): Promise<void> => {
    const { state, transport } = drive(false);
    freezeViewerTransport(state, transport)(true);
    await Promise.resolve();
    assert.equal(transport.playing, false);
  });

  test("releases once: a first release without resume keeps it paused", async (): Promise<void> => {
    const { state, transport } = drive(true);
    const release: (resume: boolean) => void = freezeViewerTransport(state, transport);
    release(false);
    release(true);
    await Promise.resolve();
    assert.equal(transport.playing, false);
    assert.equal(transport.seconds, 1.5);
  });
});
