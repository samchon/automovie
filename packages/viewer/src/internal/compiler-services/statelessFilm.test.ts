import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import { afterEach, describe, test, vi } from "vitest";

import type { IViewerClock } from "../playback/IViewerClock";
import { createViewerClock } from "../playback/createViewerClock";
import { planAudioPlayback } from "../playback/planAudioPlayback";
import { readViewerClock } from "../playback/readViewerClock";

describe("statelessFilm", (): void => {
  afterEach((): void => {
    vi.restoreAllMocks();
  });

  test("one session answers every clock and every sound", (): void => {
    const film = vi.spyOn(AutoMovieCompiler.prototype, "film", "get");
    const stopped: IViewerClock = createViewerClock([0, 4], null);
    const clock: IViewerClock = {
      ...stopped,
      transport: { ...stopped.transport, playing: true },
    };
    assert.equal(readViewerClock(clock, 1).next.second, 1);
    assert.equal(readViewerClock(clock, 2).next.second, 2);
    const plan = planAudioPlayback({
      cues: [],
      assets: [],
      clock: clock.transport,
    });
    assert.equal(plan.success, true);
    assert.equal(film.mock.contexts.length, 3);
    assert.equal(new Set(film.mock.contexts).size, 1);
  });
});
