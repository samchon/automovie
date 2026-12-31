import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderCaptureRecord } from "./AutoMovieRenderCaptureRecord";

describe("AutoMovieRenderCaptureRecord consumer boundary", () => {
  const one: string = "1".repeat(64);
  const two: string = "2".repeat(64);
  const first = { filmTime: 0, outputFrame: 0 };
  const last = { filmTime: 0.5, outputFrame: 1 };
  const coverage = {
    scope: "shot/0",
    first,
    last,
    samples: 2,
    coverage: { check: "support", key: "foot", success: true, required: true },
  };
  const baseRecord = {
    revision: "a".repeat(40),
    state: "complete",
    subject: { name: "walk" },
    rows: [
      {
        view: "front",
        pass: "beauty",
        success: true,
        file: "one.png",
        fileSha256: one,
        time: { seconds: 0, frame: 0 },
      },
      {
        view: "front",
        pass: "beauty",
        success: true,
        file: "two.png",
        fileSha256: two,
        time: { seconds: 0.5, frame: 1 },
      },
    ],
    diagnostics: { episodes: [] as unknown[], coverage: [coverage] },
  };
  const check: IAutoMovieProductionCheckCapture = {
    id: "support",
    title: "Foot rests on its support",
    scope: "front view across frames 0-1",
    kind: "capture",
    subject: "walk",
    record: "record.json",
    view: "front",
    pass: "beauty",
    occurrence: "shot/0",
    diagnostic: { check: "support", key: "foot" },
    at: { type: "frames", fromFrame: 0, endFrame: 2 },
  };

  test("exposes owned files, comparable cells and observed diagnostics cleanly", () => {
    const observed = AutoMovieRenderCaptureRecord.observe(baseRecord);
    assert.ok(observed.success);
    assert.equal(observed.value.subject, "walk");
    assert.equal(observed.value.rows.length, 2);
    assert.equal(observed.value.coverage.length, 1);

    const owned = AutoMovieRenderCaptureRecord.ownedFiles({
      ...baseRecord,
      files: ["one.png", "two.png", "sheet-0.png"],
    });
    assert.deepEqual(owned, ["one.png", "two.png", "sheet-0.png"]);
    assert.equal(
      AutoMovieRenderCaptureRecord.ownedFiles({
        ...baseRecord,
        files: ["../escape.png"],
      }),
      null,
    );

    const incomplete = AutoMovieRenderCaptureRecord.observe({
      state: "running",
      rows: [],
    });
    assert.equal(incomplete.success, false);
    assert.equal(incomplete.errors[0]?.cause, "unfinished");
    assert.equal(
      AutoMovieRenderCaptureRecord.comparison({ state: "running", rows: [] }),
      null,
    );
  });

  test("prepared capture observation reads subject once across digest changes, absence and restoration and skips digests on settled failures", () => {
    let subjectReads: number = 0;
    const trackedRecord = {
      ...baseRecord,
      subject: {
        get name(): string {
          ++subjectReads;
          return "walk";
        },
      },
    };
    const prepared = AutoMovieCompilerCheckJudging.prepareCapture({
      check,
      record: trackedRecord,
    });
    assert.deepEqual(prepared.stills, ["one.png", "two.png"]);
    assert.equal(
      prepared.judge(
        new Map([
          ["one.png", one],
          ["two.png", two],
        ]),
      ).state,
      "passed",
    );
    assert.equal(
      prepared.judge(
        new Map([
          ["one.png", "0".repeat(64)],
          ["two.png", two],
        ]),
      ).state,
      "unobserved",
    );
    assert.equal(prepared.judge(new Map([["one.png", one]])).state, "unobserved");
    assert.equal(
      prepared.judge(
        new Map([
          ["one.png", null],
          ["two.png", two],
        ]),
      ).state,
      "unobserved",
    );
    assert.equal(
      prepared.judge(
        new Map([
          ["one.png", one],
          ["two.png", two],
        ]),
      ).state,
      "passed",
    );
    assert.equal(subjectReads, 1);

    // Settled draw failure requests zero stills and reads zero digests.
    let digestReads: number = 0;
    const failedDraw = AutoMovieCompilerCheckJudging.prepareCapture({
      check,
      record: {
        ...baseRecord,
        rows: [
          {
            view: "front",
            pass: "beauty",
            success: false,
            error: "draw failed",
            time: { seconds: 0, frame: 0 },
          },
        ],
      },
    });
    assert.deepEqual(failedDraw.stills, []);
    const trackedDigests = {
      get: (): string | null => {
        ++digestReads;
        return one;
      },
    } as unknown as ReadonlyMap<string, string | null>;
    assert.equal(failedDraw.judge(trackedDigests).state, "failed");
    assert.equal(failedDraw.judge(trackedDigests).state, "failed");
    assert.equal(digestReads, 0);
  });
});
