import type { IAutoMovieCapturePlanRequest, IAutoMovieCaptureRequestEntry } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("capture request text", () => {
  test("writes an explicit subject, sampling, views and stroke", () => {
    const request: IAutoMovieCapturePlanRequest = {
      subject: "hero",
      sampling: { kind: "at", seconds: [1, 2.5] },
      events: [],
      window: 3,
      threshold: 10,
      views: ["front", "top"],
      passes: ["beauty"],
      sweep: null,
      margin: 0,
      budget: { longest: 1568, smallest: 200, reduction: "area" },
      round: null,
      compare: null,
      tolerance: 0,
      inspection: {
        parts: [], hide: [], shade: "beauty", surface: true, marks: [],
        sliver: null, section: null, xray: false, stroke: 4, label: [],
        color: [], trail: [], reach: 1, ticks: 5, grid: null, underlay: null, pick: [],
      },
    };
    const expected: IAutoMovieCaptureRequestEntry[] = [
      ["subject", "hero"], ["at", "1,2.5"], ["views", "front;top"], ["stroke", "4"],
    ];
    assert.deepEqual(AutoMovieRenderCapture.formatPlanRequest(request), expected);
    assert.deepEqual(AutoMovieRenderCapture.parsePlanRequest(new Map(expected)), request);
  });

  test("identifies individual malformed values by key and spelling", () => {
    const invalid: readonly [string, string][] = [
      ["from", "soon"], ["from", "-1"], ["to", "x"], ["rate", "0"],
      ["at", "1,later"], ["at", ""], ["events", "-2"], ["window", "-1"],
      ["threshold", "101"], ["longest", "0"], ["reduction", "bicubic"],
      ["round", "a/b"], ["compare", ".hidden"], ["views", ";"],
      ["passes", "sepia"], ["passes", "clay,clay"], ["views", "front;front"],
      ["sweep", " "], ["subject", " "],
    ];
    for (const [key, text] of invalid)
      assert.throws(
        () => AutoMovieRenderCapture.parsePlanRequest(new Map([[key, text]])),
        (error: unknown): boolean =>
          error instanceof Error && error.message.startsWith(`Capture ${key} "${text}"`),
      );
  });

  test("refuses invalid relationships, out-of-range values and unknown inspection shades", () => {
    const cases: readonly [string, RegExp][] = [
      ["from=3&to=2", /to "2".*after from/u],
      ["longest=300&smallest=400", /smallest "400".*at most longest/u],
      ["views=1,2:3,4,5", /views "1,2:3,4,5"/u],
      ["compare=before&tolerance=256", /tolerance "256"/u],
      ["at=1&rate=5", /at excludes .*rate/u],
      ["passes=clay&shade=depth", /passes and shade/u],
      ["margin=0.1", /margin applies only with sweep/u],
      ["tolerance=1", /tolerance applies only with compare/u],
      ["round=r1&compare=r1", /round "r1".*itself/u],
      ["shade=sepia", /shade "sepia"/u],
    ];
    for (const [text, message] of cases)
      assert.throws(
        () => AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(text)),
        message,
      );
  });

  test("accepts zero origins and margins, equal size limits and maximum tolerance", () => {
    const request: IAutoMovieCapturePlanRequest =
      AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(
        "from=0&window=0&compare=b&tolerance=255&longest=300&smallest=300&sweep=a&margin=0",
      ));
    assert.deepEqual(request.sampling, { kind: "even", from: 0, to: null, rate: 5 });
    assert.deepEqual(request.budget, { longest: 300, smallest: 300, reduction: "area" });
    assert.equal(request.window, 0);
    assert.equal(request.margin, 0);
    assert.equal(request.tolerance, 255);
  });
});

describe("capture arguments", () => {
  test("reads inline values, following values and a standalone switch", () => {
    const expected: IAutoMovieCaptureRequestEntry[] = [
      ["at", "1"], ["subject", "hero"], ["xray", ""], ["views", "front"],
    ];
    assert.deepEqual(
      [...AutoMovieRenderCapture.readArguments(["--at=1", "--subject", "hero", "--xray", "--views", "front"])],
      expected,
    );
  });

  test("refuses duplicate keys, bare values and empty option names", () => {
    const invalid: readonly [readonly string[], RegExp][] = [
      [["--at=1", "--at", "2"], /--at is given twice/u],
      [["at=1"], /"at=1" is not an option/u],
      [["--"], /"--" is not an option/u],
    ];
    for (const [argv, message] of invalid)
      assert.throws(() => AutoMovieRenderCapture.readArguments(argv), message);
  });
});
