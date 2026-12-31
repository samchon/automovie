import type { IAutoMoviePlayback } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { createInspectorPlayback } from "./createInspectorPlayback";

describe("createInspectorPlayback", (): void => {
  function open(): {
    playhead: AutoMovieViewerInspectorPlayhead;
    reports: IInspectorReportStore;
    playback: IAutoMoviePlayback;
  } {
    const playhead: AutoMovieViewerInspectorPlayhead = new AutoMovieViewerInspectorPlayhead();
    const reports: IInspectorReportStore = createInspectorReportStore();
    return {
      playhead,
      reports,
      playback: createInspectorPlayback({
        playhead,
        reports,
        seek: (seconds: number): void => playhead.seek(seconds),
        page: () => ({ width: 1000, height: 700, picture: { width: 640, height: 360 } }),
      }),
    };
  }

  test("releases every frame listener if the second subscription fails", async (): Promise<void> => {
    for (const size of [8, 16]) {
      const { reports, playback } = open();
      const refusal = new Error("error channel unavailable");
      let live = 0;
      Object.assign(reports, {
        subscribe: (kind: { id: string }) => {
          if (kind.id === INSPECTOR_REPORTS.error.id) throw refusal;
          live++;
          return () => { live--; };
        },
      });
      for (let index = 0; index < size; index++) await assert.rejects(playback.ready, refusal);
      assert.equal(live, 0);
    }
  });

  test("needs no listener for a settled frame and releases both after a cleanup failure", async (): Promise<void> => {
    for (const size of [8, 16]) {
      const { reports, playback } = open();
      let starts = 0;
      let releases = 0;
      const subscribe = reports.subscribe;
      Object.assign(reports, {
        subscribe: (kind: Parameters<typeof subscribe>[0], look: () => void) => {
          starts++;
          const release = subscribe(kind, look);
          return () => {
            releases++;
            release();
            if (kind.id === INSPECTOR_REPORTS.frame.id) throw new Error("release refused");
          };
        },
      });
      const waiting = [playback.ready, playback.ready];
      reports.publish(INSPECTOR_REPORTS.frame, { mediaTime: 0, wallTime: 1 });
      for (const ready of waiting) await assert.rejects(ready, /release refused/u);
      assert.deepEqual([starts, releases], [4, 4]);
      reports.publish(INSPECTOR_REPORTS.error, "ignored after the frame");
      for (let index = 0; index < size; index++) await playback.ready;
      assert.equal(starts, 4);
    }
  });

  test("plays, pauses and seeks the page's playhead", async (): Promise<void> => {
    const { playhead, playback } = open();
    playhead.setDuration(4);
    assert.equal(playback.duration, 4);
    assert.equal(playback.paused, true);
    await playback.play();
    assert.equal(playback.paused, false);
    playback.currentTime = 1.5;
    assert.equal(playback.currentTime, 1.5);
    playback.pause();
    assert.equal(playback.paused, true);
  });

  test("is ready with the first frame, and tells why there is none", async (): Promise<void> => {
    const { reports, playback } = open();
    const ready: Promise<void> = playback.ready;
    reports.publish(INSPECTOR_REPORTS.frame, { mediaTime: 0, wallTime: 1 });
    await ready;
    await playback.ready;
    reports.clear();
    const refused: Promise<void> = playback.ready;
    reports.publish(INSPECTOR_REPORTS.error, "no raster");
    await assert.rejects(refused, /no raster/u);
  });

  test("tells each shown frame until it is told to stop", (): void => {
    const { reports, playback } = open();
    const frames: IAutoMoviePlayback.IFrame[] = [];
    const stop: () => void = playback.presented((frame) => frames.push(frame));
    reports.publish(INSPECTOR_REPORTS.frame, { mediaTime: 0, wallTime: 1 });
    // A subject that is gone shows no frame.
    reports.clear();
    stop();
    reports.publish(INSPECTOR_REPORTS.frame, { mediaTime: 1, wallTime: 2 });
    assert.deepEqual(frames, [{ mediaTime: 0, wallTime: 1 }]);
  });

  test("asks for a window that leaves the film its own pixels beside the controls", (): void => {
    const { reports, playback } = open();
    assert.throws(() => playback.size, /not ready/u);
    reports.publish(INSPECTOR_REPORTS.facts, {
      paths: [],
      marks: [],
      passes: [],
      views: [],
      colorsOf: () => null,
      viewOptions: [],
      events: [],
      width: 1080,
      height: 1920,
      durationSeconds: 4,
      fps: 24,
      sound: false,
    });
    assert.deepEqual(playback.size, { width: 1080, height: 1920 });
    assert.equal(playback.frameRate, 24);
    assert.deepEqual(playback.page(), { width: 1440, height: 2260 });
  });
});
