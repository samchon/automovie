import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderFrameGrid, AutoMovieRenderScrub } from "../index";
import { statelessFilmClock } from "../internal/compiler-services/statelessFilmClock";

test("keeps encoded stills and the closing preview on their respective clocks", () => {
  // At 4 Hz the last fifth of a second is a partial frame. At 24000/1001 Hz
  // the film ends exactly four frames after its start.
  for (const [fps, durationSeconds, expected, end] of [
    [4, 0.7, [0, 0.25, 0.5], 3],
    [24_000 / 1001, 1001 / 6000, [0, 1001 / 24_000, 1001 / 12_000, 1001 / 8000], 4],
  ] as const) {
    const last = AutoMovieRenderFrameGrid.last(durationSeconds, fps);
    assert.equal(last, end);
    const encoded = AutoMovieRenderScrub.frameTimes(fps, durationSeconds);
    assert.equal(encoded.length, expected.length);
    for (const [index, time] of expected.entries())
      assert(nclose(encoded[index]!, time, Number.EPSILON));
    const request = { fps, durationSeconds, from: 0, to: durationSeconds };
    for (const stride of [{ every: 1 }, { step: 1 / fps }])
      assert.deepEqual(AutoMovieRenderScrub.planViewerFrameTimes({ ...request, ...stride }), encoded);
    for (const frame of [last, 1, 0, last - 1, 1, last]) {
      const second = AutoMovieRenderFrameGrid.time(frame, durationSeconds, fps);
      assert.equal(second, frame === last ? durationSeconds : encoded[frame]);
      assert.equal(AutoMovieRenderFrameGrid.nearest(second, durationSeconds, fps, last), frame);
    }
    assert.equal(AutoMovieRenderFrameGrid.nearest(
      durationSeconds - Number.EPSILON, durationSeconds, fps, last,
    ), last - 1);
    const at = [durationSeconds, 0.017, durationSeconds];
    assert.deepEqual(AutoMovieRenderScrub.planViewerFrameTimes({ fps, durationSeconds, at }),
      [0.017, durationSeconds]);
    assert.deepEqual(at, [durationSeconds, 0.017, durationSeconds]);
  }
});

test("distinguishes an empty grid interval from a contradictory still request", () => {
  const range = { fps: 8, durationSeconds: 2, from: 0.02, to: 0.1, every: 1 };
  assert.deepEqual(AutoMovieRenderScrub.planViewerFrameTimes(range), []);
  assert.throws(() => AutoMovieRenderScrub.planViewerFrameTimes({ ...range, at: [0.05] }),
    /either at seconds/);
  assert.throws(() => AutoMovieRenderScrub.planViewerFrameTimes({ ...range, every: 0.5 }),
    /positive whole/);
  assert.deepEqual(AutoMovieRenderScrub.frameTimes(8, 0), []);
  assert.equal(AutoMovieRenderFrameGrid.last(0, 8), 0);
});

test("answers presentation and encoded frame-grid queries without opening a compiler session", () => {
  // Old code constructed a fresh `new AutoMovieCompiler({ capacity: 0 }).film.clock` on every call,
  // returning distinct clock instances; the sessionless reader returns the shared stateless clock.
  const firstClock = statelessFilmClock();
  const secondClock = statelessFilmClock();
  assert.strictEqual(firstClock, secondClock);
  assert.equal(Object.isFrozen(firstClock), true);
  const directClock = AutoMovieCompiler.statelessFilm().clock;
  assert.deepEqual(firstClock.rate(24), directClock.rate(24));
  assert.deepEqual(
    firstClock.rate(24_000 / 1001),
    directClock.rate(24_000 / 1001),
  );

  const duration: number = 10;
  const fps: number = 24;
  const last: number = AutoMovieRenderFrameGrid.last(duration, fps);
  assert.equal(last, 240);
  for (let frame: number = 0; frame < 100; ++frame) {
    const second: number = AutoMovieRenderFrameGrid.time(frame, duration, fps);
    assert.equal(AutoMovieRenderFrameGrid.nearest(second, duration, fps, last), frame);
  }
  const ntsc: number[] = AutoMovieRenderScrub.frameTimes(24_000 / 1001, 1001 / 6000);
  assert.equal(ntsc.length, 4);
  assert.notEqual(ntsc[1], AutoMovieRenderFrameGrid.time(1, duration, fps));
});
