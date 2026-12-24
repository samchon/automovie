import type {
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
    statement: { path: [id], passes: [] }, location: { file: "yard.ts", line: 1, column: 1 },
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
  test("tells what a staging missed at the pictures of each play that shows it", (): void => {
    // The first play shows the seconds 1 to 5 at double rate, the second one 2 to 4.
    const edit: IAutoMovieProductionReader = createTestProduction([
      { shot: "a", start: 1, duration: 2, rate: 2 }, { shot: "a", start: 2, duration: 2 },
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

  test("has nothing to tell of a performed play", (): void => {
    const read = prepareStagingReports(createTestProduction([{ shot: "a", duration: 1 }], 4), prepareDiagnosticFrame(4, 1));
    assert.deepEqual(read(0), { findings: [], coverage: [] });
  });
});
