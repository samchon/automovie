import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import { planAudioPlayback } from "./planAudioPlayback";

function requestOf(props: {
  cues: readonly {
    asset: string;
    seconds: number;
    gain: number;
    offsetSeconds?: number;
    rate?: number;
    durationSeconds?: number;
    pan?: number;
  }[];
  seconds: number;
  rate: number;
  lengths: Record<string, number>;
}): AutoMovieViewerAudio.IPlanPlaybackRequest {
  return {
    clock: {
      clock: "film", interval: [0, 60], second: props.seconds, rate: props.rate,
      mode: "once", playing: true, grid: null,
    },
    cues: props.cues.map((cue) => ({
      id: cue.asset, digest: "revision", asset: cue.asset, clock: "film",
      start: cue.seconds, offset: cue.offsetSeconds ?? 0, gain: cue.gain,
      duration: cue.durationSeconds ?? null, pan: cue.pan ?? 0, rate: cue.rate ?? 1,
    })),
    assets: Object.entries(props.lengths).map(([asset, duration]) => ({
      asset, digest: "revision", duration,
    })),
  };
}

describe("planAudioPlayback", (): void => {
  test("resumes sounding cues, schedules future cues and omits expired cues", (): void => {
    const planned = planAudioPlayback(requestOf({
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
      }));
    assert(planned.success);
    const starts: AutoMovieViewerAudio.IStart[] = planned.value;
    const expected: AutoMovieViewerAudio.IStart[] = [
      {
        id: "a", digest: "revision", asset: "a",
        delay: 0,
        offset: 3,
        duration: 7,
        gain: 0.5,
        pan: 0,
        playbackRate: 2,
      },
      {
        id: "b", digest: "revision", asset: "b",
        delay: 1.5,
        offset: 0,
        duration: 1,
        gain: 1,
        pan: -1,
        playbackRate: 1,
      },
    ];
    const tolerance: number = 1e-12;
    type NumericField = Exclude<keyof AutoMovieViewerAudio.IStart, "asset" | "digest" | "id">;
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
    const planned = planAudioPlayback(requestOf({
        cues: [
          { asset: "later", seconds: 3, gain: 1, durationSeconds: 1 },
          { asset: "ended", seconds: 1, gain: 1, durationSeconds: 1 },
          { asset: "now", seconds: 1, gain: 0.5, offsetSeconds: 1, rate: 2 },
        ],
        seconds: 2,
        rate: 0.5,
        lengths: { later: 4, ended: 4, now: 5 },
      }));
    assert(planned.success);
    assert.deepEqual(
      planned.value,
      [
        { id: "later", digest: "revision", asset: "later", delay: 2, offset: 0, duration: 1, gain: 1, pan: 0, playbackRate: 0.5 },
        { id: "now", digest: "revision", asset: "now", delay: 0, offset: 3, duration: 2, gain: 0.5, pan: 0, playbackRate: 1 },
      ],
    );
  });

  test("sounds after every seek what the delivered timeline holds, from zero through cuts and gaps", (): void => {
    // Two cues that meet at second 1, a second of silence, and a last one.
    const timeline = [
      { asset: "opening", from: 0, to: 1 },
      { asset: "next", from: 1, to: 2 },
      { asset: "last", from: 3, to: 4 },
    ];
    const sample: number = 1 / 48_000;
    /** The sounds of the film at an instant, each with the second of its file. */
    const delivered = (second: number): [string, number][] =>
      timeline
        .filter(({ from, to }): boolean => from <= second && second < to)
        .map(({ asset, from }): [string, number] => [asset, Math.floor((second - from) / sample)]);
    for (const seek of [0, sample, 1 - sample, 1, 2 - sample, 2, 2.5, 3, 4 - sample, 4, 0]) {
      const planned = planAudioPlayback(requestOf({
        cues: timeline.map(({ asset, from, to }) => ({ asset, seconds: from, durationSeconds: to - from, gain: 1 })),
        seconds: seek,
        rate: 1,
        lengths: { opening: 1, next: 1, last: 1 },
      }));
      assert(planned.success);
      for (let step: number = 0; step <= 8; ++step) {
        // Instants in the middle of a sample, so that no rounding decides a side.
        const second: number = seek + (step / 2) + sample / 2;
        const wait: number = second - seek;
        const played: [string, number][] = planned.value
          .filter(({ delay, duration }): boolean => delay <= wait && wait < delay + duration)
          .map(({ asset, delay, offset }): [string, number] => [asset, Math.floor((offset + wait - delay) / sample)]);
        assert.deepEqual(played, delivered(second), `seek ${seek} at ${second}`);
      }
    }
  });

  test("refuses zero transport speed without any cues", (): void => {
    const refused = planAudioPlayback(requestOf({
      cues: [], seconds: 0, rate: 0, lengths: {},
    }));
    assert(!refused.success);
    assert.equal(refused.value, null);
    assert.ok(refused.errors.length > 0);
  });

  test("reports each missing asset at its cue while keeping available starts in order", (): void => {
    const planned = planAudioPlayback(requestOf({
      cues: [
        { asset: "a", seconds: 1, gain: 1 },
        { asset: "x", seconds: 2, gain: 1 },
        { asset: "b", seconds: 3, gain: 1 },
        { asset: "y", seconds: 4, gain: 1 },
      ],
      seconds: 0,
      rate: 1,
      lengths: { a: 1, b: 1 },
    }));
    assert(!planned.success && planned.value !== null);
    assert.deepEqual(planned.value.map(({ asset }) => asset), ["a", "b"]);
    assert.deepEqual(
      planned.errors.map(({ domain, severity, path, value, location }) => ({
        domain, severity, path, value, time: location?.filmTime,
      })),
      [
        { domain: "compiler", severity: "error", path: "$input.cues[1].asset", value: "x", time: 2 },
        { domain: "compiler", severity: "error", path: "$input.cues[3].asset", value: "y", time: 4 },
      ],
    );
  });

  test("uses only authored asset lengths, including a deliberately named prototype key", (): void => {
    const cues = [{ asset: "toString", seconds: 0, gain: 1 }];
    const missing = planAudioPlayback(requestOf({ cues, seconds: 0, rate: 1, lengths: {} }));
    assert(!missing.success);
    assert.equal(missing.value, null);
    assert.equal(missing.errors[0]?.value, "toString");
    const supplied = planAudioPlayback(requestOf({
      cues, seconds: 0, rate: 1, lengths: { toString: 2 },
    }));
    assert(supplied.success);
    assert.deepEqual(
      supplied.value,
      [{
        id: "toString", digest: "revision", asset: "toString", delay: 0, offset: 0, duration: 2, gain: 1,
        pan: 0, playbackRate: 1,
      }],
    );
  });

  test("refuses a changed source revision and preserves its cue identity", (): void => {
    const request = requestOf({
      cues: [{ asset: "voice", seconds: 1, gain: 1 }],
      seconds: 0, rate: 1, lengths: { voice: 2 },
    });
    const result = planAudioPlayback({
      ...request, assets: [{ asset: "voice", digest: "changed", duration: 2 }],
    });
    assert(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.location?.subject, "voice");
  });

  test("keeps source-clock offsets independent of transport rate and prior plans", () => {
    const request: AutoMovieViewerAudio.IPlanPlaybackRequest = requestOf({
      cues: [{ asset: "slow", seconds: 0, offsetSeconds: 1, rate: 0.5, gain: 0.3 }],
      seconds: 2,
      rate: 1.5,
      lengths: { slow: 5 },
    });
    const first = planAudioPlayback(request);
    assert(first.success);
    assert.deepEqual(first.value, [{
      id: "slow", digest: "revision", asset: "slow",
      delay: 0,
      offset: 2,
      duration: 3,
      gain: 0.3,
      pan: 0,
      playbackRate: 0.75,
    }]);
    Reflect.set(first.value[0]!, "offset", 20);
    assert.equal(planAudioPlayback(request).value?.[0]?.offset, 2);
    assert.equal(request.cues[0]?.offset, 1);
  });
});
