import { AutoMovieEngineCaptureRecord } from "@automovie/engine";
import assert from "node:assert/strict";

/**
 * Scenarios:
 *
 * 1. A stored current audit and motion trail retain their original records.
 * 2. Both public readers expose the same film, shot and witness times from
 *    an older capture, preserving the order and untouched geometry.
 * 3. Conflicting clocks, invalid intervals and misaligned trails are refused.
 */
export function test_engine_render_capture_record_time(): void {
  const current = capture(false);
  const legacy = capture(true);
  const oldBytes = JSON.stringify(legacy);
  const currentComparison = AutoMovieEngineCaptureRecord.comparison(current);
  const legacyComparison = AutoMovieEngineCaptureRecord.comparison(legacy);
  assert(currentComparison && legacyComparison);
  assert.equal(currentComparison.rows, current.rows);
  assert.equal(currentComparison.diagnostics, current.diagnostics);
  assert.deepEqual(legacyComparison, currentComparison);

  const currentObservation = AutoMovieEngineCaptureRecord.observe(current);
  const legacyObservation = AutoMovieEngineCaptureRecord.observe(legacy);
  assert(currentObservation.success && legacyObservation.success);
  assert.equal(currentObservation.episodes, current.diagnostics.episodes);
  assert.equal(currentObservation.coverage, current.diagnostics.coverage);
  assert.deepEqual(legacyObservation, currentObservation);
  assert.deepEqual(legacyObservation.unmatched[0]?.uncovered, [
    { start: 1, end: 1.5 },
  ]);
  assert.equal(JSON.stringify(legacy), oldBytes);

  const drawn = current.rows[0]!;
  const trail = drawn.motionTrails[0]!;
  const firstSample = trail.motion.samples[0]!;
  const secondSample = trail.motion.samples[1]!;
  assert.equal(legacyComparison.rows[0]?.time, legacy.rows[0]?.time);
  const legacyRow = legacyComparison.rows[0];
  assert(legacyRow?.success);
  assert.equal(
    legacyRow.motionTrails?.[0]?.positions,
    legacy.rows[0]?.motionTrails[0]?.positions,
  );

  for (const sampleTime of [
    { filmTime: 1, filmSeconds: 1.5 },
    { filmTime: "1", filmSeconds: 1 },
    { filmTime: 1, outputFrame: -1 },
    { filmTime: 1, shot: { path: "turn", time: 0.25, seconds: 0.75 } },
    { filmTime: 1.125 },
  ]) {
    refuse({
      ...current,
      rows: [
        {
          ...drawn,
          motionTrails: [
            {
              ...trail,
              motion: {
                samples: [{ ...firstSample, time: sampleTime }, secondSample],
              },
            },
          ],
        },
      ],
    });
  }
  refuse({
    ...current,
    rows: [
      {
        ...drawn,
        motionTrails: [
          {
            ...trail,
            times: [1.5, 1],
            motion: { samples: [secondSample, firstSample] },
          },
        ],
      },
    ],
  });
  const episode = current.diagnostics.episodes[0]!;
  const { first } = episode;
  refuse({
    ...current,
    diagnostics: {
      ...current.diagnostics,
      episodes: [
        {
          ...episode,
          first: {
            ...first,
            finding: {
              ...first.finding,
              witness: {
                ...first.finding.witness,
                interval: { from: 2, to: 1 },
              },
            },
          },
        },
      ],
    },
  });
}

function refuse(value: unknown): void {
  assert.equal(AutoMovieEngineCaptureRecord.comparison(value), null);
  assert.deepEqual(AutoMovieEngineCaptureRecord.observe(value), {
    success: false,
    reason: "malformed",
  });
}

function capture(legacy: boolean) {
  const first = clock(legacy, 1, 24, 0.25);
  const last = clock(legacy, 1.5, 36, 0.75);
  const interval = legacy ? { from: 1, to: 1.5 } : { start: 1, end: 1.5 };
  const finding = {
    check: "contact",
    key: "walker",
    code: "gap",
    paths: ["walker"],
    category: "error",
    confidence: "confirmed",
    message: "Foot lost contact.",
    witness: { time: clock(legacy, 1.25, 30, 0.5), interval },
  };
  return {
    type: "complete",
    subject: { name: "film" },
    files: ["frame.png"],
    rows: [
      {
        index: 0,
        name: "frame",
        sheet: "sheet.png",
        row: 0,
        column: 0,
        label: null,
        selection: { kind: "whole", parts: [] },
        view: "front",
        pass: "colour",
        time: { seconds: 1, frame: 24 },
        success: true,
        file: "frame.png",
        hash: "pixels",
        backend: null,
        camera: null,
        repeat: null,
        resolved: null,
        motionTrails: [
          {
            path: "walker",
            stationary: false,
            times: [1, 1.5],
            positions: [0, 0, 0, 1, 0.25, 0],
            motion: {
              samples: [
                {
                  time: first,
                  entry: 0,
                  projection: { status: "unprojectable" },
                },
                { time: last, entry: 0, projection: { status: "behind" } },
              ],
            },
          },
        ],
      },
    ],
    diagnostics: {
      observedOutputFrames: 2,
      expectedOutputFrames: 2,
      hasBlockingFinding: true,
      unresolvedRequiredCoverage: false,
      episodes: [
        {
          scope: "turn",
          first: { time: first, finding },
          worst: { time: last, finding },
          last,
          samples: 2,
        },
      ],
      coverage: [
        {
          scope: "turn",
          first,
          last,
          samples: 2,
          coverage: {
            check: "contact",
            key: "walker",
            required: true,
            success: true,
          },
        },
      ],
    },
    comparison: {
      findings: {
        success: true,
        entries: [
          {
            scope: "turn",
            check: "contact",
            key: "walker",
            state: "unmatched",
            category: "error",
            uncovered: [interval],
          },
        ],
      },
    },
  };
}

function clock(
  legacy: boolean,
  filmTime: number,
  outputFrame: number,
  time: number,
) {
  return legacy
    ? {
        filmSeconds: filmTime,
        outputFrame,
        shot: { path: "turn", seconds: time },
      }
    : { filmTime, outputFrame, shot: { path: "turn", time } };
}
