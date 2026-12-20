import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { playViewerTransport } from "./playViewerTransport";

describe("playViewerTransport", (): void => {
  /** A transport's timing state, public fields and producer record. */
  interface IDriven {
    state: IViewerTransportState;
    transport: IViewerTransportView;
    placed: number[];
  }

  /**
   * A paused transport over [0, 4] reviewing [1, 2], at `seconds`, rate 0.5,
   * whose clock reads 500 ms.
   */
  function drive(
    seconds: number,
    audio?: AutoMovieViewerTransport.IAudio,
  ): IDriven {
    const placed: number[] = [];
    return {
      placed,
      state: {
        options: {
          place: (at: number): void => {
            placed.push(at);
          },
          available: { start: 0, end: 4 },
          frameRate: { numerator: 10, denominator: 1 },
          now: (): number => 500,
          ...(audio === undefined ? {} : { audio }),
        },
        rate: 0.5,
        wall: 0,
        origin: 0,
        generation: 0,
      },
      transport: {
        seconds,
        playing: false,
        sound: true,
        error: "earlier refusal",
        interval: { start: 1, end: 2 },
        available: { start: 0, end: 4 },
      },
    };
  }

  test("anchors the clock at the committed second inside the interval", async (): Promise<void> => {
    const { state, transport, placed } = drive(1.5);
    await playViewerTransport(state, transport);
    assert.deepEqual(placed, []);
    assert.equal(transport.playing, true);
    assert.equal(transport.error, null);
    assert.equal(state.wall, 500);
    assert.equal(state.origin, 1.5);
  });

  test("restarts at the interval's start from its end or before it", async (): Promise<void> => {
    // The interval is half-open for playback: its end restarts too.
    for (const seconds of [0.5, 2, 3]) {
      const { state, transport, placed } = drive(seconds);
      await playViewerTransport(state, transport);
      assert.deepEqual(placed, [1]);
      assert.equal(transport.seconds, 1);
      assert.equal(state.origin, 1);
      assert.equal(transport.playing, true);
    }
  });

  test("starts sound at the second and rate before running the clock, unless muted", async (): Promise<void> => {
    const started: [number, number, boolean][] = [];
    const audio: AutoMovieViewerTransport.IAudio = {
      play: async (seconds: number, rate: number): Promise<void> => {
        started.push([seconds, rate, sounding.transport.playing]);
      },
      pause: (): void => {},
    };
    const sounding: IDriven = drive(1.5, audio);
    await playViewerTransport(sounding.state, sounding.transport);
    assert.deepEqual(started, [[1.5, 0.5, false]]);
    assert.equal(sounding.transport.playing, true);

    const muted: IDriven = drive(1.5, audio);
    muted.transport.sound = false;
    await playViewerTransport(muted.state, muted.transport);
    assert.equal(started.length, 1);
    assert.equal(muted.transport.playing, true);
  });

  test("never runs a start that a pause superseded while sound was starting", async (): Promise<void> => {
    let settle: () => void = (): void => {};
    const audio: AutoMovieViewerTransport.IAudio = {
      play: (): Promise<void> =>
        new Promise<void>((resolve: () => void): void => {
          settle = resolve;
        }),
      pause: (): void => {},
    };
    const { state, transport } = drive(1.5, audio);
    const started: Promise<void> = playViewerTransport(state, transport);
    pauseViewerTransport(state, transport);
    settle();
    await started;
    assert.equal(transport.playing, false);
    assert.equal(state.wall, 0);
  });

  test("records and rethrows a sound refusal, paused", async (): Promise<void> => {
    const audio: AutoMovieViewerTransport.IAudio = {
      play: async (): Promise<void> => {
        throw new Error("no sound");
      },
      pause: (): void => {},
    };
    const { state, transport } = drive(1.5, audio);
    await assert.rejects(playViewerTransport(state, transport), /no sound/u);
    assert.equal(transport.error, "no sound");
    assert.equal(transport.playing, false);
  });

  test("drops a refusal of a start a pause superseded", async (): Promise<void> => {
    let refuse: (reason: Error) => void = (): void => {};
    const audio: AutoMovieViewerTransport.IAudio = {
      play: (): Promise<void> =>
        new Promise<void>((_resolve: () => void, reject: (reason: Error) => void): void => {
          refuse = reject;
        }),
      pause: (): void => {},
    };
    const { state, transport } = drive(1.5, audio);
    const started: Promise<void> = playViewerTransport(state, transport);
    pauseViewerTransport(state, transport);
    refuse(new Error("late refusal"));
    await started;
    assert.equal(transport.error, null);
    assert.equal(transport.playing, false);
  });
});
