import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
  IAutoMovieStagedEvent,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingReportStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { prepareDiagnosticFrame } from "./prepareDiagnosticFrame";
import { prepareIntervalReader } from "./prepareIntervalReader";
import { prepareStagingReports } from "./prepareStagingReports";

/** A miss of ten centimetres that is worst at its end. */
function missed(start: number, end: number): IAutoMovieStagingAnswer {
  return { interval: { start, end }, part: null, worst: end, outcome: { type: "nearest", remains: { value: -0.1, unit: "m" }, against: [] } };
}

function statement(
  id: string,
  answers: readonly IAutoMovieStagingAnswer[],
  fields: Partial<IAutoMovieStagingReportStatement> = {},
): IAutoMovieStagingReportStatement {
  return {
    statement: { path: [id], passes: [] },
    answers, unread: [], assumed: [], removed: null, ...fields,
  };
}

function begin(id: string, bodies: readonly number[]): IAutoMovieStagedEvent {
  return {
    second: 0, statement: { path: [id], passes: [] }, kind: "begin", bodies: Int32Array.from(bodies),
    relation: -1, normal: null, point: null, impulse: null, speed: null,
  };
}

describe("prepareStagingReports", (): void => {
  test("Defer staging endpoint reads and share unchanged report and force label data", (): void => {
    const counts: number[] = [];
    for (const size of [8, 16]) {
      for (const unread of [[], ["time"]]) {
        let reads: number = 0;
        const answers = Array.from({ length: size }, (_, i): IAutoMovieStagingAnswer => ({
          interval: {
            get start(): number { ++reads; return 1 - (i + 1) / size; },
            get end(): number { ++reads; return 1 + (i + 1) / size; },
          },
          part: null, worst: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "proof" },
        }));
        const edit = createTestProduction([{ shot: "a", duration: 4 }], 4);
        const read = prepareStagingReports(stageTestProduction(edit, {
          "play-0": { bodies: [], report: { statements: [statement("hold", answers, { unread })] } },
        }), prepareDiagnosticFrame(4, 4));
        assert.deepEqual(read(1).findings.map(({ witness }) => witness.interval),
          unread.length ? [{ start: 0, end: 2 }] : []);
        assert.deepEqual(read(3).findings, []);
        counts.push(reads);
      }
    }
    assert.deepEqual(counts, [0, 16, 0, 32]);
  });

  test("reads each staging once and never asks for loads to show a report", (): void => {
    const counts: number[][] = [];
    for (const size of [8, 16]) {
      const plays = Array.from({ length: size }, () => ({ shot: "a", duration: 1 }));
      const source = stageTestProduction(createTestProduction(plays, 4),
        Object.fromEntries(plays.map((_, i) => [`play-${i}`, { bodies: ["cart"] }])));
      let stages = 0;
      let loads = 0;
      const methods: Pick<IAutoMovieProductionReader, "staging" | "stagingLoads"> = {
        staging: (id) => {
          stages++;
          return source.staging(id);
        },
        stagingLoads: () => {
          loads++;
          return { success: true, value: [] };
        },
      };
      const production = Object.assign(Object.create(source) as IAutoMovieProductionReader, methods);
      const read = prepareStagingReports(production, prepareDiagnosticFrame(4, size));
      for (let i = 0; i < size; i++) assert.deepEqual(read(i).findings, []);
      counts.push([stages, loads]);
    }
    assert.deepEqual(counts, [[8, 0], [16, 0]]);
  });

  test("tells what a staging missed at the pictures of each play that shows it", (): void => {
    // The first play shows the seconds 1 to 5 at double rate, the second one 2 to 4.
    const edit: IAutoMovieProductionReader = createTestProduction([
      { shot: "a", start: 1, duration: 4, rate: 2 }, { shot: "a", start: 2, duration: 2 },
    ], 4);
    const yard = {
      bodies: ["cart", "horse"], motion: { events: [begin("lift", [1])] },
      report: { statements: [statement("lift", [missed(3, 3), missed(6, 7)])] },
    };
    const read = prepareStagingReports(
      stageTestProduction(edit, { "play-0": yard, "play-1": yard }), prepareDiagnosticFrame(4, 4));
    const told = (second: number): readonly unknown[] => read(second).findings.map(({ code, paths, witness }) => [code, paths, witness.interval, witness.time]);
    // The moment 3 s is seen at 1 s of the first play and again at 3 s. What the cut leaves out is not told.
    assert.deepEqual(told(1), [["nearest", ["horse"], { start: 1, end: 1 }, { filmTime: 1 }]]);
    assert.deepEqual(told(3), [["nearest", ["horse"], { start: 3, end: 3 }, { filmTime: 3 }]]);
    assert.deepEqual(told(2), []);
    const [finding] = read(1).findings;
    assert.equal(finding?.blocks, false);
    assert.deepEqual(finding?.witness.measurements, [{ name: "remains", value: 0.1, unit: "m" }]);
    assert.equal(read(1).coverage[0]?.key, finding?.key);
  });

  test("tells pairs, limits, unread fields and assumptions of any body, and nothing that was met", (): void => {
    const edit: IAutoMovieProductionReader = createTestProduction([{ shot: "a", duration: 4 }], 4);
    const read = prepareStagingReports(stageTestProduction(edit, { "play-0": {
      bodies: ["crane", "crate"],
      report: {
        statements: [statement("swing", [], { unread: ["pace"], assumed: [{ type: "duration" }], removed: 0.5 })],
        limits: [{ limit: { type: "limit", body: "crane", part: "boom", field: "range", limit: { value: 60, unit: "deg" } }, answer: missed(1, 2) }],
        pairs: [
          { a: "crane", b: "crate", meeting: null, least: null, answer: { ...missed(1, 2), outcome: { type: "untested", missing: "a solid" }, worst: null } },
          { a: "crate", b: "crate", meeting: null, least: null, answer: { ...missed(0, 4), outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "proof" } } },
        ],
        rounds: [{ work: "load", bodies: ["crane"], interval: { start: 1, end: 2 }, rounds: 8, remains: { value: 3, unit: "deg" } }],
      },
    } }), prepareDiagnosticFrame(4, 4));
    assert.deepEqual(read(1.5).findings.map(({ code, paths }) => [code, paths]), [
      ["unread", []], ["removed", []], ["assumed", []], ["nearest", ["crane"]], ["untested", ["crane", "crate"]], ["unsettled", ["crane"]],
    ]);
    // What speaks of no second stands over the whole motion.
    assert.deepEqual(read(3).findings.map(({ code }) => code), ["unread", "removed", "assumed"]);
    assert.match(read(1.5).findings[3]!.message, /boom of crane, 60 deg/u);
  });

  test("has nothing to tell of a play without misses", (): void => {
    const read = prepareStagingReports(createTestProduction([{ shot: "a", duration: 1 }], 4), prepareDiagnosticFrame(4, 1));
    assert.deepEqual(read(0), { findings: [], coverage: [] });
  });

  test("queries projected intervals in sublinear time while preserving original order", (): void => {
    let intervalReads: number = 0;
    const makeFinding = (
      id: number,
      start: number,
      end: number,
      time?: number,
    ): IAutoMovieInspectionDiagnostics.IFinding => {
      const interval = { start, end };
      const witness: IAutoMovieInspectionDiagnostics.IWitness = {
        ...(time === undefined ? {} : { time: { filmTime: time }, point: { x: id, y: 0, z: 0 } }),
        get interval() {
          ++intervalReads;
          return interval;
        },
      };
      return {
        check: "staging",
        key: `f-${id}`,
        code: "nearest",
        category: "warning",
        blocks: false,
        confidence: "confirmed",
        message: `finding ${id}`,
        paths: [`body-${id}`],
        witness,
      };
    };
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [
      makeFinding(0, 0, 400),
      ...Array.from({ length: 400 }, (_, i) => makeFinding(i + 1, i, i + 0.5, i + 0.25)),
      makeFinding(401, 0, 400),
    ];
    const frameAt = (second: number): number => Math.floor(second * 4);
    const read = prepareIntervalReader(findings, frameAt);

    // Query at filmTime = 200.25 (matches 0, 201, 401): exact, frame, and window modes.
    intervalReads = 0;
    const exactResult = read(200.25, undefined, true);
    assert.deepEqual(exactResult.map((f) => f.key), ["f-0", "f-201", "f-401"]);
    assert.ok(exactResult[1]!.witness.point !== undefined);
    assert.ok(intervalReads < 50, `exact query read ${intervalReads} intervals`);

    intervalReads = 0;
    const frameResult = read(200.3, undefined, false);
    assert.deepEqual(frameResult.map((f) => f.key), ["f-0", "f-201", "f-401"]);
    assert.ok(frameResult[1]!.witness.point !== undefined);
    assert.ok(intervalReads < 50, `frame query read ${intervalReads} intervals`);

    intervalReads = 0;
    const windowResult = read(200, { start: 199.4, end: 201.1 }, false);
    assert.deepEqual(windowResult.map((f) => f.key), ["f-0", "f-200", "f-201", "f-202", "f-401"]);
    assert.ok(windowResult[1]!.witness.point === undefined);
    assert.ok(windowResult[2]!.witness.point !== undefined);
    assert.ok(intervalReads < 50, `window query read ${intervalReads} intervals`);
  });
});
