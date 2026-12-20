import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { tickViewerTransport } from "./tickViewerTransport";

describe("tickViewerTransport", (): void => {
  /** A transport's timing state, public fields, clock and producer record. */
  interface IDriven {
    state: IViewerTransportState;
    transport: IViewerTransportView;
    placed: number[];
    elapse(milliseconds: number): void;
  }

  /**
   * A transport at 10 fps over [0, 4], playing from `origin` at `rate` since
   * wall time 0.
   */
  function drive(origin: number, rate: number): IDriven {
    let wall: number = 0;
    const placed: number[] = [];
    return {
      placed,
      elapse: (milliseconds: number): void => {
        wall += milliseconds;
      },
      state: {
        options: {
          place: (seconds: number): void => {
            placed.push(seconds);
          },
          available: { start: 0, end: 4 },
          frameRate: { numerator: 10, denominator: 1 },
          now: (): number => wall,
        },
        rate,
        wall: 0,
        origin,
        generation: 0,
      },
      transport: {
        seconds: origin,
        playing: true,
        sound: true,
        error: null,
        interval: { start: 0, end: 4 },
        available: { start: 0, end: 4 },
      },
    };
  }

  test("places the latest whole frame the scaled wall time reaches", (): void => {
    const normal: IDriven = drive(0, 1);
    normal.elapse(1500);
    assert.equal(tickViewerTransport(normal.state, normal.transport), true);
    assert.deepEqual(normal.placed, [1.5]);
    // Half speed: 1.5 s of wall time reaches 0.75 s, whose frame is 0.7 s.
    const slowed: IDriven = drive(0, 0.5);
    slowed.elapse(1500);
    assert.equal(tickViewerTransport(slowed.state, slowed.transport), true);
    assert.equal(slowed.transport.seconds, 0.7);
    assert.equal(slowed.transport.playing, true);
  });

  test("places nothing while the same frame is due or the clock is stopped", (): void => {
    const driven: IDriven = drive(1, 1);
    driven.elapse(50);
    assert.equal(tickViewerTransport(driven.state, driven.transport), false);
    driven.transport.playing = false;
    driven.elapse(1000);
    assert.equal(tickViewerTransport(driven.state, driven.transport), false);
    assert.deepEqual(driven.placed, []);
  });

  test("never snaps below an origin off the frame grid", (): void => {
    // 0.25 s + 30 ms is 0.28 s, whose grid frame 0.2 s precedes the origin.
    const driven: IDriven = drive(0.25, 1);
    driven.elapse(30);
    assert.equal(tickViewerTransport(driven.state, driven.transport), false);
    assert.equal(driven.transport.seconds, 0.25);
  });

  test("places the exact interval end and pauses past it", (): void => {
    const driven: IDriven = drive(0, 1);
    driven.transport.interval = { start: 0, end: 2.25 };
    driven.elapse(20_000);
    assert.equal(tickViewerTransport(driven.state, driven.transport), true);
    assert.deepEqual(driven.placed, [2.25]);
    assert.equal(driven.transport.playing, false);
    assert.equal(driven.state.generation, 1);
  });

  test("holds a fractional-rate frame until the exact off-grid end", (): void => {
    const driven: IDriven = drive(0, 1);
    driven.state.options.frameRate = { numerator: 24000, denominator: 1001 };
    driven.transport.interval = { start: 0, end: 1.02 };
    driven.elapse(1010);
    assert(tickViewerTransport(driven.state, driven.transport));
    assert.equal(driven.transport.seconds, 1.001);
    driven.elapse(10);
    assert(tickViewerTransport(driven.state, driven.transport));
    assert.equal(driven.transport.seconds, 1.02);
    assert.equal(driven.transport.playing, false);
  });

  test("records a producer refusal, pauses and rethrows", (): void => {
    const driven: IDriven = drive(0, 1);
    driven.state = {
      ...driven.state,
      options: {
        ...driven.state.options,
        place: (): void => {
          throw new Error("unplaceable");
        },
      },
    };
    driven.elapse(1000);
    assert.throws(
      (): boolean => tickViewerTransport(driven.state, driven.transport),
      /unplaceable/u,
    );
    assert.equal(driven.transport.error, "unplaceable");
    assert.equal(driven.transport.playing, false);
    assert.equal(driven.transport.seconds, 0);
  });
});
