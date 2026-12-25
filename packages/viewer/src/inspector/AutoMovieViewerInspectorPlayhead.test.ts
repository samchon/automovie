import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieViewerInspectorPlayhead } from "../index";

describe("AutoMovieViewerInspectorPlayhead", (): void => {
  test("subscribe notifies all listeners even when one throws and honors unsubscribe", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(4);
    const seen: number[] = [];
    const offA = playhead.subscribe((): void => {
      seen.push(1);
      throw new Error("first listener failed");
    });
    const offB = playhead.subscribe((): void => {
      seen.push(2);
    });
    assert.throws((): void => playhead.seek(2), /first listener failed/u);
    assert.deepEqual(seen, [1, 2]);
    offA();
    offB();
    seen.length = 0;
    playhead.seek(3);
    assert.deepEqual(seen, []);
  });

  test("setDuration clamps second and interval without counting a jump and refuses invalid durations", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(6);
    playhead.set({ interval: [1, 5] });
    playhead.seek(4.5);
    const jumpBefore = playhead.getSnapshot().jump;
    playhead.setDuration(3);
    assert.equal(playhead.getSnapshot().seconds, 3);
    assert.deepEqual(playhead.getSnapshot().interval, [1, 3]);
    assert.equal(playhead.getSnapshot().jump, jumpBefore);

    for (const bad of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(
        (): void => playhead.setDuration(bad),
        new RegExp(String(bad), "u"),
      );
    }
  });

  test("play restarts from interval start when at end or outside and stays paused with zero duration", (): void => {
    const empty = new AutoMovieViewerInspectorPlayhead();
    empty.play();
    assert.equal(empty.getSnapshot().playing, false);

    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(5);
    playhead.set({ interval: [1, 3] });
    playhead.seek(3);
    const jumpBefore = playhead.getSnapshot().jump;
    playhead.play();
    assert.equal(playhead.getSnapshot().playing, true);
    assert.equal(playhead.getSnapshot().seconds, 1);
    assert.equal(playhead.getSnapshot().jump, jumpBefore + 1);
  });

  test("pause stops on the shown second and re-anchors under a frame grid", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(3);
    playhead.set({
      rate: 1,
      grid: { rate: { numerator: 10, denominator: 1 }, origin: 0 },
    });
    playhead.play();
    playhead.advance(0.15);
    assert.equal(playhead.getSnapshot().seconds, 0.1);
    playhead.pause();
    assert.equal(playhead.getSnapshot().playing, false);
    assert.equal(playhead.getSnapshot().seconds, 0.1);
    playhead.play();
    playhead.advance(0.06);
    // Re-anchored at 0.1, so +0.06 has not yet reached 0.2.
    assert.equal(playhead.getSnapshot().seconds, 0.1);
  });

  test("seek clamps to duration when paused, to interval while playing, and refuses non-finite seconds", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(5);
    playhead.set({ interval: [1, 3] });
    playhead.seek(4.5);
    assert.equal(playhead.getSnapshot().seconds, 4.5);

    const before = playhead.getSnapshot();
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.throws((): void => playhead.seek(bad), RangeError);
    }
    assert.equal(playhead.getSnapshot(), before);

    playhead.play();
    const jumpBefore = playhead.getSnapshot().jump;
    playhead.seek(4.5);
    assert.equal(playhead.getSnapshot().seconds, 3);
    assert.equal(playhead.getSnapshot().jump, jumpBefore + 1);
    // Seeking to the current second does not increment jump.
    playhead.seek(3);
    assert.equal(playhead.getSnapshot().jump, jumpBefore + 1);
  });

  test("setRate and set name refused fields and keep the clock unchanged", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(4);
    playhead.setRate(2);
    assert.equal(playhead.getSnapshot().rate, 2);

    const before = playhead.getSnapshot();
    assert.throws((): void => playhead.setRate(0), /rate/iu);
    assert.throws((): void => playhead.setRate(-1), /rate/iu);
    assert.throws((): void => playhead.setRate(Number.NaN), /rate/iu);
    assert.throws((): void => playhead.set({ rate: 0 }), /rate/iu);
    assert.throws((): void => playhead.set({ interval: [0, 5] }), /interval/iu);
    assert.throws((): void => playhead.set({ interval: [3, 1] }), /interval/iu);
    assert.throws(
      (): void =>
        playhead.set({
          grid: { rate: { numerator: 0, denominator: 1 }, origin: 0 },
        }),
      /grid/iu,
    );
    assert.equal(playhead.getSnapshot(), before);

    playhead.seek(3.5);
    playhead.set({ interval: [1, 2] });
    assert.equal(playhead.getSnapshot().seconds, 2);
  });

  test("advance steps across once, loop and grid clocks and refuses negative or non-finite time", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(3);
    playhead.seek(1);
    playhead.setRate(0.5);
    playhead.play();

    const moving = playhead.getSnapshot();
    assert.throws((): void => playhead.advance(-1), RangeError);
    assert.throws((): void => playhead.advance(Number.NaN), RangeError);
    assert.throws(
      (): void => playhead.advance(Number.POSITIVE_INFINITY),
      RangeError,
    );
    assert.equal(playhead.getSnapshot(), moving);

    playhead.advance(2);
    assert.equal(playhead.getSnapshot().seconds, 2);
    playhead.advance(10);
    assert.equal(playhead.getSnapshot().seconds, 3);
    assert.equal(playhead.getSnapshot().playing, false);

    playhead.set({ interval: [1, 2], mode: "loop", rate: 1 });
    playhead.play();
    const jumpBefore = playhead.getSnapshot().jump;
    playhead.advance(1.25);
    assert.equal(playhead.getSnapshot().seconds, 1.25);
    assert.equal(playhead.getSnapshot().playing, true);
    assert.equal(playhead.getSnapshot().jump, jumpBefore + 1);
  });
});
