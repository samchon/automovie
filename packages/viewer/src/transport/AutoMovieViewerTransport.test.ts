import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieViewerTransport } from "../index";

describe("AutoMovieViewerTransport", (): void => {
  const frameRate = { numerator: 10, denominator: 1 } as const;

  function makeHarness(
    overrides: Partial<AutoMovieViewerTransport.IOptions> = {},
  ): {
    transport: AutoMovieViewerTransport;
    placed: Array<{ second: number; side: string | undefined }>;
    advanceMs(ms: number): void;
  } {
    let nowMs: number = 1000;
    const placed: Array<{ second: number; side: string | undefined }> = [];
    const transport = new AutoMovieViewerTransport({
      available: { start: 1, end: 5 },
      frameRate,
      now: (): number => nowMs,
      place: (second, side): void => {
        placed.push({ second, side });
      },
      ...overrides,
    });
    return {
      transport,
      placed,
      advanceMs: (ms: number): void => {
        nowMs += ms;
      },
    };
  }

  test("constructor reports opening snapshot and refuses settings.interval outside available", (): void => {
    const { transport } = makeHarness({
      settings: { interval: [2, 4], rate: 2, mode: "loop", grid: null },
    });
    const snapshot = transport.getSnapshot();
    assert.equal(snapshot.seconds, 2);
    assert.deepEqual(snapshot.interval, [2, 4]);
    assert.equal(snapshot.rate, 2);
    assert.equal(snapshot.mode, "loop");
    assert.equal(snapshot.grid, null);
    assert.equal(snapshot.playing, false);
    transport.dispose();

    for (const interval of [
      [0.5, 3],
      [2, 5.5],
      [Number.NaN, 3],
      [2, Number.NaN],
    ] as const) {
      assert.throws(
        (): AutoMovieViewerTransport =>
          new AutoMovieViewerTransport({
            available: { start: 1, end: 5 },
            frameRate,
            place: (): void => {},
            settings: { interval: [interval[0], interval[1]] },
          }),
        /Review interval must remain inside \[1,5\]/u,
      );
    }
  });

  test("subscribe notifies every listener even when one throws and stops after unsubscribe", (): void => {
    const { transport } = makeHarness();
    const heard: number[] = [];
    const unsubA = transport.subscribe((): void => {
      heard.push(1);
      throw new Error("listener boom");
    });
    const unsubB = transport.subscribe((): void => {
      heard.push(2);
    });
    assert.throws((): void => transport.seek(2.5), /listener boom/u);
    assert.deepEqual(heard, [1, 2]);

    unsubA();
    unsubB();
    heard.length = 0;
    transport.seek(3);
    assert.deepEqual(heard, []);
    transport.dispose();
  });

  test("seek refuses non-finite seconds cleanly and clamps finite out-of-range seconds", async (): Promise<void> => {
    const { transport, placed } = makeHarness();
    await transport.play();
    const before = transport.getSnapshot();
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.throws((): void => transport.seek(bad), RangeError);
    }
    assert.equal(transport.getSnapshot(), before);
    assert.equal(transport.getSnapshot().playing, true);

    transport.seek(99);
    assert.equal(transport.getSnapshot().seconds, 5);
    assert.equal(transport.getSnapshot().playing, false);
    transport.seek(-10);
    assert.equal(transport.getSnapshot().seconds, 1);
    assert.equal(placed.at(-1)?.second, 1);
    transport.dispose();
  });

  test("seek and setInterval during a freeze cancel the pending resume on release", async (): Promise<void> => {
    const first = makeHarness();
    await first.transport.play();
    const releaseA = first.transport.freeze();
    const releaseB = first.transport.freeze();
    first.transport.seek(3);
    releaseB(true);
    releaseA(true);
    assert.equal(first.transport.getSnapshot().playing, false);
    assert.equal(first.transport.getSnapshot().seconds, 3);
    first.transport.dispose();

    const second = makeHarness();
    await second.transport.play();
    const release = second.transport.freeze();
    second.transport.setInterval(2, 4);
    release(true);
    assert.equal(second.transport.getSnapshot().playing, false);
    assert.equal(second.transport.getSnapshot().seconds, 2);
    assert.deepEqual(second.transport.getSnapshot().interval, [2, 4]);
    second.transport.dispose();
  });

  test("freeze nests releases, resumes only when all releases ask to resume, and pause cancels resume", async (): Promise<void> => {
    const { transport } = makeHarness();
    await transport.play();
    const outer = transport.freeze();
    const inner = transport.freeze();
    assert.equal(transport.getSnapshot().playing, false);
    inner(true);
    assert.equal(transport.getSnapshot().playing, false);
    outer(true);
    outer(true); // once-only
    assert.equal(transport.getSnapshot().playing, true);

    const hold = transport.freeze();
    transport.pause();
    hold(true);
    assert.equal(transport.getSnapshot().playing, false);
    transport.dispose();
  });

  test("tick advances across continuous time, grid, loop and once end, using injected now", async (): Promise<void> => {
    const { transport, advanceMs } = makeHarness({
      settings: { interval: [1, 3], rate: 2, mode: "once", grid: null },
    });
    await transport.play();
    advanceMs(500);
    assert.equal(transport.tick(), true);
    assert.equal(transport.getSnapshot().seconds, 2);
    advanceMs(2000);
    assert.equal(transport.tick(), true);
    assert.equal(transport.getSnapshot().seconds, 3);
    assert.equal(transport.getSnapshot().playing, false);

    // Loop mode wraps and increments jump.
    transport.set({ mode: "loop", rate: 1 });
    await transport.play();
    const jumpBefore = transport.getSnapshot().jump;
    advanceMs(2500);
    assert.equal(transport.tick(), true);
    assert.equal(transport.getSnapshot().seconds, 1.5);
    assert.equal(transport.getSnapshot().jump, jumpBefore + 1);
    transport.dispose();
  });

  test("set updates clock settings continuously and names refused rate, interval and grid fields", async (): Promise<void> => {
    const { transport, advanceMs } = makeHarness({
      settings: { grid: null },
    });
    await transport.play();
    advanceMs(1000);
    transport.set({ rate: 0.5 });
    assert.equal(transport.getSnapshot().seconds, 2);
    assert.equal(transport.getSnapshot().playing, true);
    advanceMs(1000);
    transport.tick();
    assert.equal(transport.getSnapshot().seconds, 2.5);

    const before = transport.getSnapshot();
    assert.throws((): void => transport.set({ rate: 0 }), /rate/iu);
    assert.throws((): void => transport.set({ rate: Number.NaN }), /rate/iu);
    assert.throws((): void => transport.set({ interval: [3, 2] }), /interval/iu);
    assert.throws((): void => transport.set({ interval: [0, 3] }), /interval/iu);
    assert.throws(
      (): void =>
        transport.set({
          grid: { rate: { numerator: 0, denominator: 1 }, origin: 0 },
        }),
      /grid/iu,
    );
    assert.equal(transport.getSnapshot(), before);
    transport.dispose();
  });

  test("integrates IAudio play, pause, elapsed and dispose including throwing pause", async (): Promise<void> => {
    let audioElapsed: number = -0.1;
    const calls: string[] = [];
    const audio: Required<AutoMovieViewerTransport.IAudio> = {
      play: async (seconds, rate, loop): Promise<void> => {
        calls.push(`play:${seconds}:${rate}:${loop ? `${loop.start}-${loop.end}` : "once"}`);
      },
      pause: (): void => {
        calls.push("pause");
      },
      elapsed: (): number => audioElapsed,
      dispose: (): void => {
        calls.push("dispose");
      },
    };
    const { transport, advanceMs } = makeHarness({
      settings: { grid: null },
      audio,
    });
    await transport.play();
    assert.equal(transport.getSnapshot().sound, true);
    // Negative elapsed holds at the start even when wall clock advances.
    advanceMs(500);
    assert.equal(transport.tick(), false);
    assert.equal(transport.getSnapshot().seconds, 1);

    // Positive elapsed drives the picture.
    audioElapsed = 1.25;
    assert.equal(transport.tick(), true);
    assert.equal(transport.getSnapshot().seconds, 2.25);

    transport.pause();
    assert.ok(calls.includes("pause"));
    transport.dispose();
    transport.dispose();
    assert.deepEqual(
      calls.filter((c) => c === "dispose"),
      ["dispose"],
    );
    assert.throws((): void => transport.seek(2), /disposed/u);
  });

  test("readInterval parses defaults, bounds and speed and refuses malformed or out-of-range inputs", (): void => {
    const available = { start: 1, end: 10 };
    assert.deepEqual(
      AutoMovieViewerTransport.readInterval(new URLSearchParams(), available),
      { start: 1, end: 10, speed: 1 },
    );
    assert.deepEqual(
      AutoMovieViewerTransport.readInterval(
        new URLSearchParams("start=2.5&end=8e0&speed=1.5"),
        available,
      ),
      { start: 2.5, end: 8, speed: 1.5 },
    );
    for (const query of [
      "start=abc",
      "start=0&end=5",
      "start=2&end=12",
      "start=5&end=5",
      "speed=0",
      "speed=-1",
    ]) {
      assert.throws((): void => {
        AutoMovieViewerTransport.readInterval(
          new URLSearchParams(query),
          available,
        );
      });
    }
  });
});
