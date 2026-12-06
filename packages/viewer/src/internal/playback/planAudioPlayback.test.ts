import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import { planAudioPlayback } from "./planAudioPlayback";

describe("planAudioPlayback", (): void => {
  test("resumes sounding cues, schedules future cues and omits expired cues", (): void => {
    const starts: AutoMovieViewerAudio.IStart[] =
      planAudioPlayback({
        cues: [
          { asset: "a", seconds: 0, gain: 0.5, offsetSeconds: 1 },
          {
            asset: "b",
            seconds: 5,
            gain: 1,
            durationSeconds: 2,
            rate: 0.5,
            pan: -1,
          },
          { asset: "c", seconds: 0, gain: 1, durationSeconds: 1 },
        ],
        seconds: 2,
        rate: 2,
        lengths: { a: 10, b: 4, c: 4 },
      });
    const expected: AutoMovieViewerAudio.IStart[] = [
      {
        asset: "a",
        delay: 0,
        offset: 3,
        duration: 3.5,
        gain: 0.5,
        pan: 0,
        playbackRate: 2,
      },
      {
        asset: "b",
        delay: 1.5,
        offset: 0,
        duration: 1,
        gain: 1,
        pan: -1,
        playbackRate: 1,
      },
    ];
    const tolerance: number = 1e-12;
    type NumericField = Exclude<keyof AutoMovieViewerAudio.IStart, "asset">;
    const numericFields: readonly NumericField[] = [
      "delay",
      "offset",
      "duration",
      "gain",
      "pan",
      "playbackRate",
    ];
    assert.deepEqual(
      starts.map((start): string => start.asset),
      expected.map((start): string => start.asset),
    );
    for (const [index, want] of expected.entries()) {
      const have: AutoMovieViewerAudio.IStart = starts[index]!;
      for (const field of numericFields)
        assert.ok(
          Math.abs(have[field] - want[field]) <= tolerance,
          want.asset + " " + field,
        );
    }
  });

  test("omits a cue at its exact exclusive end and preserves source order", (): void => {
    assert.deepEqual(
      planAudioPlayback({
        cues: [
          { asset: "later", seconds: 3, gain: 1, durationSeconds: 1 },
          { asset: "ended", seconds: 1, gain: 1, durationSeconds: 1 },
          { asset: "now", seconds: 1, gain: 0.5, offsetSeconds: 1, rate: 2 },
        ],
        seconds: 2,
        rate: 0.5,
        lengths: { later: 4, ended: 4, now: 5 },
      }),
      [
        { asset: "later", delay: 2, offset: 0, duration: 2, gain: 1, pan: 0, playbackRate: 0.5 },
        { asset: "now", delay: 0, offset: 3, duration: 2, gain: 0.5, pan: 0, playbackRate: 1 },
      ],
    );
  });

  test("refuses zero transport speed without any cues", (): void => {
    assert.throws(
      () => planAudioPlayback({
        cues: [], seconds: 0, rate: 0, lengths: {},
      }),
      /Invalid audio playback instant or rate/,
    );
  });

  test("refuses cues for unknown assets", (): void => {
    assert.throws(
      () => planAudioPlayback({
        cues: [{ asset: "x", seconds: 0, gain: 1 }],
        seconds: 0,
        rate: 1,
        lengths: {},
      }),
      /Unknown audio asset x/,
    );
  });

  test("uses only authored asset lengths, including a deliberately named prototype key", (): void => {
    const cues = [{ asset: "toString", seconds: 0, gain: 1 }];
    assert.throws(
      () => planAudioPlayback({
        cues, seconds: 0, rate: 1, lengths: {},
      }),
      /Unknown audio asset toString/,
    );
    assert.deepEqual(
      planAudioPlayback({
        cues, seconds: 0, rate: 1, lengths: { toString: 2 },
      }),
      [{
        asset: "toString", delay: 0, offset: 0, duration: 2, gain: 1,
        pan: 0, playbackRate: 1,
      }],
    );
  });

  test("keeps source-clock offsets independent of transport rate and prior plans", () => {
    const request: AutoMovieViewerAudio.IPlanPlaybackRequest = {
      cues: [{ asset: "slow", seconds: 0, offsetSeconds: 1, rate: 0.5, gain: 0.3 }],
      seconds: 2,
      rate: 1.5,
      lengths: { slow: 5 },
    };
    const first = planAudioPlayback(request);
    assert.deepEqual(first, [{
      asset: "slow",
      delay: 0,
      offset: 2,
      duration: 4,
      gain: 0.3,
      pan: 0,
      playbackRate: 0.75,
    }]);
    first[0]!.offset = 20;
    assert.equal(planAudioPlayback(request)[0]?.offset, 2);
    assert.equal(request.cues[0]?.offsetSeconds, 1);
  });
});
