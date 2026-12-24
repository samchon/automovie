import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDecodedFrameAudit } from "@automovie/interface";

import { auditDecodedFrames } from "./auditDecodedFrames";

const A: string = "0123456789abcdef0123456789abcdef";
const B: string = "fedcba9876543210fedcba9876543210";

/** A frame MD5 report on a 1/48 clock: two ticks a frame at 24 fps. */
function report(...rows: string[]): string {
  return ["#format: frame checksums", "#version: 2", "#tb 0: 1/48", "#stream#, dts, pts, duration, size, hash", ...rows].join("\n");
}

describe("auditDecodedFrames", (): void => {
  test("reads each frame on its exact interval and the indices that repeat the frame before", (): void => {
    const audit: IAutoMovieDecodedFrameAudit = auditDecodedFrames(
      report("0, 0, 0, 2, 921600, " + A, "0, 2, 2, 2, 921600, " + A.toUpperCase(), "0, 4, 4, 2, 921600, " + B, "0, 6, 6, 2, 921600, " + B),
      4,
      24,
    );
    assert.deepEqual(audit, {
      frameCount: 4,
      durationSeconds: 4 / 24,
      timeBase: [1, 48],
      frames: [
        { stream: 0, pts: 0, duration: 2, md5: A },
        { stream: 0, pts: 2, duration: 2, md5: A },
        { stream: 0, pts: 4, duration: 2, md5: B },
        { stream: 0, pts: 6, duration: 2, md5: B },
      ],
      repeatedImages: [1, 3],
    });
  });

  test("skips blank lines and other comments, and reads CRLF lines", (): void => {
    const audit: IAutoMovieDecodedFrameAudit = auditDecodedFrames(`#tb 0: 1/24\r\n\r\n# note\r\n0,0,0,1,4,${A}\r\n`, 1, 24);
    assert.deepEqual([audit.timeBase, audit.frames.length, audit.repeatedImages], [[1, 24], 1, []]);
  });

  test("refuses a commission without frames or a positive rate", (): void => {
    const cases: [frames: number, fps: number][] = [[0, 24], [1, 0]];
    for (const [frames, fps] of cases)
      assert.throws((): unknown => auditDecodedFrames(report(), frames, fps), {
        message: "A decoded audit requires a positive frame count and rate",
      });
  });

  test("refuses a report it cannot read, naming the defect", (): void => {
    const cases: [label: string, text: string, message: string][] = [
      ["two time bases", `#tb 0: 1/24\n#tb 0: 1/24\n0,0,0,1,4,${A}`, "Duplicate decoded time base"],
      ["a zero time base", `#tb 0: 0/24\n0,0,0,1,4,${A}`, "Invalid decoded time base"],
      // Both terms round to 2^53 as doubles, so the ratio cannot name its interval.
      ["an unsafe time base", `#tb 0: 9007199254740993/9007199254740992\n0,0,0,1,4,${A}`, "Invalid decoded time base"],
      ["five fields", report("0, 0, 0, 2, 4"), "Malformed decoded video row"],
      ["a fractional field", report(`0, 0, 0, 2.5, 4, ${A}`), "Malformed decoded video row"],
      ["a short hash", report(`0, 0, 0, 2, 4, ${A.slice(1)}`), "Malformed decoded video row"],
      ["another stream", report(`1, 0, 0, 2, 4, ${A}`), "Invalid decoded video timing or raster extent"],
      ["a reordered frame", report(`0, 1, 0, 2, 4, ${A}`), "Invalid decoded video timing or raster extent"],
      ["a negative time", report(`0, -2, -2, 2, 4, ${A}`), "Invalid decoded video timing or raster extent"],
      ["no duration", report(`0, 0, 0, 0, 4, ${A}`), "Invalid decoded video timing or raster extent"],
      ["no bytes", report(`0, 0, 0, 2, 0, ${A}`), "Invalid decoded video timing or raster extent"],
      ["an excess frame", report(`0, 0, 0, 2, 4, ${A}`, `0, 2, 2, 2, 4, ${B}`), "Decoded video contains excess frames"],
      ["no time base", `0,0,0,1,4,${A}`, "Decoded video is missing its time base or commissioned frames"],
      ["no frames", report(), "Decoded video is missing its time base or commissioned frames"],
    ];
    for (const [label, text, message] of cases)
      assert.throws((): unknown => auditDecodedFrames(text, 1, 24), { message }, label);
  });

  test("reads an exact rate, on its own clock and on the nearest tick of another", (): void => {
    const rate = { numerator: 24_000, denominator: 1001 };
    const exact: string = `#tb 0: 1/24000\n0,0,0,1001,4,${A}\n0,1001,1001,1001,4,${B}`;
    assert.equal(auditDecodedFrames(exact, 2, rate).durationSeconds, 2002 / 24_000);
    assert.equal(auditDecodedFrames(exact, 2, 24_000 / 1001).durationSeconds, 2002 / 24_000);
    // The second frame begins at 41.708 ms.
    assert.equal(auditDecodedFrames(`#tb 0: 1/1000\n0,0,0,41,4,${A}\n0,42,42,42,4,${B}`, 2, rate).frameCount, 2);
    assert.throws((): unknown => auditDecodedFrames(`#tb 0: 1/1000\n0,0,0,42,4,${A}\n0,41,41,42,4,${B}`, 2, rate), {
      message: "Decoded frame 1 does not cover its exact presentation interval",
    });
  });

  test("refuses a frame off its exact presentation interval", (): void => {
    // A frame late, a frame short, and a clock coarser than a frame.
    const cases: [text: string, index: number][] = [
      [report(`0, 0, 0, 2, 4, ${A}`, `0, 4, 4, 2, 4, ${B}`), 1],
      [report(`0, 0, 0, 1, 4, ${A}`, `0, 2, 2, 2, 4, ${B}`), 0],
      [`#tb 0: 1/12\n0,0,0,1,4,${A}\n0,1,1,1,4,${B}`, 0],
    ];
    for (const [text, index] of cases)
      assert.throws((): unknown => auditDecodedFrames(text, 2, 24), {
        message: `Decoded frame ${index} does not cover its exact presentation interval`,
      });
  });
});
