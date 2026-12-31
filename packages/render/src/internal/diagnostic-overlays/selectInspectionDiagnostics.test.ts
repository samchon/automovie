import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { reduceInspectionEpisodes } from "./reduceInspectionEpisodes";
import { selectInspectionDiagnostics } from "./selectInspectionDiagnostics";

const pair = ["dancer/hand", "wall"] as const;
const obligation = { check: "collision", key: "dancer-wall", required: true, paths: pair };
const present: IAutoMovieInspectionDiagnostics.IFinding = {
  check: obligation.check,
  key: obligation.key,
  paths: pair,
  code: "scene-penetration",
  category: "error",
  confidence: "confirmed",
  message: "The dancer's hand crosses the wall.",
  witness: { rank: 0.125 },
};

/** Selected and unselected obligations at two independently authored film samples. */
function audit(): IAutoMovieInspectionDiagnostics.IAudit {
  return reduceInspectionEpisodes([
    {
      scope: "wide",
      time: { filmTime: 2, outputFrame: 48 },
      coverage: [
        { ...obligation, success: false, type: "excluded", reason: "allowance", basis: "static" },
        { ...obligation, key: "bound", success: false, type: "deferred", reason: "budget", basis: "swept" },
        { ...obligation, key: "missing", success: false, type: "unsupported", reason: "missing contact" },
        { ...obligation, key: "nested", paths: ["dancer.children[0]"], success: true },
        { ...obligation, key: "elsewhere", paths: ["dancer2/hand"], success: true },
      ],
      findings: [],
    },
    {
      scope: "wide",
      time: { filmTime: 3, outputFrame: 72 },
      coverage: [{ ...obligation, success: true, basis: "static" }],
      findings: [present],
    },
  ]);
}

void test("skips unrelated and unsuccessful ranges before reading episode intervals", () => {
  const counts = [8, 16].map((size) => {
    const record = reduceInspectionEpisodes(Array.from({ length: size }, (_, i) => ({
      scope: "film", time: { filmTime: i, outputFrame: 2 * i },
      coverage: [{ ...obligation, success: true as const }],
      findings: [present],
    })));
    let visits = 0;
    const episodes = record.episodes.map((episode) => ({
      ...episode,
      get firstSample() { ++visits; return episode.firstSample ?? episode.first.time; },
    }));
    const coverage = record.coverage.flatMap((range) => [
      { ...range, coverage: { ...obligation, success: false as const, type: "deferred" as const, reason: "budget" } },
      { ...range, coverage: { ...obligation, success: true as const, paths: ["other"] } },
    ]);
    const selected = selectInspectionDiagnostics({
      observations: { ...record, episodes, coverage }, paths: ["dancer"],
    });
    assert.equal(selected.episodes.length, size);
    assert.equal(selected.coverage.length, size);
    assert.ok(selected.coverage.every(({ status }) => status === "deferred"));
    const skipped = visits;
    const included = selectInspectionDiagnostics({
      observations: { ...record, episodes }, paths: ["dancer"],
    });
    assert.equal(included.coverage.length, size);
    assert.ok(included.coverage.every(({ status }) => status === "checked-with-findings"));
    return [skipped, visits - skipped];
  });
  assert.deepEqual(counts.map(([skipped]) => skipped), [0, 0]);
  assert.ok(counts[0]![1]! <= 16 && counts[1]![1]! <= 32);
});

void test("selects complete path segments and original proof without filling skipped frames", () => {
  const recorded = audit();
  const selected = selectInspectionDiagnostics({ observations: recorded, paths: ["dancer"] });
  assert.deepEqual(selected.coverage.map(({ range, status }) => [
    range.first.outputFrame, range.last.outputFrame, range.coverage.key, status,
  ]), [
    [48, 48, "dancer-wall", "excluded"],
    [48, 48, "bound", "deferred"],
    [48, 48, "missing", "unsupported"],
    [48, 48, "nested", "checked-clear"],
    [72, 72, "dancer-wall", "checked-with-findings"],
  ]);
  assert.equal(selected.totalCoverage, 6);
  assert.equal(selected.totalEpisodes, 1);
  assert.equal(selected.episodes[0]?.worst.finding, present);
  assert.equal(selected.episodes[0]?.worst.time.outputFrame, 72);
  assert.deepEqual(selected.coverage[0]?.range.coverage.paths, pair);
  assert.equal(recorded.hasBlockingFinding, true);
  assert.deepEqual(selectInspectionDiagnostics({
    observations: recorded, paths: ["dancer", "unobserved"],
  }).coverage, []);
  assert.deepEqual(selectInspectionDiagnostics({
    observations: recorded, paths: ["dancer2"],
  }).episodes, []);
  assert.deepEqual(selectInspectionDiagnostics({
    observations: recorded, paths: ["dancer"], scope: "wide", check: "collision", key: "bound",
  }).coverage.map(({ status }) => status), ["deferred"]);
});

void test("selects the same evidence from a record read from its file and keeps unlocated facts separate", () => {
  const recorded = audit();
  assert.deepEqual(
    selectInspectionDiagnostics({ observations: JSON.parse(JSON.stringify(recorded)), paths: ["dancer"] }),
    selectInspectionDiagnostics({ observations: recorded, paths: ["dancer"] }),
  );
  const coverage = recorded.coverage.map((range) => {
    const { paths: _paths, basis: _basis, ...row } = range.coverage;
    return { ...range, coverage: row };
  });
  const unlocated = selectInspectionDiagnostics({ observations: { ...recorded, coverage }, paths: ["dancer"] });
  assert.equal(unlocated.coverage.length, 0);
  assert.equal(unlocated.episodes.length, 1);
});

void test("gives each coverage range the outcome of its own samples when the policy splits a continuing episode", () => {
  const sample = (frame: number, required: boolean, findings: readonly IAutoMovieInspectionDiagnostics.IFinding[]): IAutoMovieInspectionDiagnostics => ({
    scope: "shot",
    time: { filmTime: frame / 24, outputFrame: frame },
    coverage: [{ ...obligation, required, success: true }],
    findings,
  });
  // Frames 5 to 8 alternate optional and required checks; frames 6 and 7 see
  // the penetration, so one episode spans four one-frame coverage ranges.
  const observations: IAutoMovieInspectionDiagnostics.IAudit = reduceInspectionEpisodes([
    sample(5, false, []),
    sample(6, true, [present]),
    sample(7, false, [present]),
    sample(8, true, []),
  ]);
  const selected = selectInspectionDiagnostics({ observations, paths: ["dancer"] });
  assert.deepEqual(
    selected.coverage.map(({ range, status }) => [range.first.outputFrame, range.last.outputFrame, status]),
    [
      [5, 5, "checked-clear"],
      [6, 6, "checked-with-findings"],
      [7, 7, "checked-with-findings"],
      [8, 8, "checked-clear"],
    ],
  );
});

void test("retains the witness's film time and checks coverage at the enclosing sample", () => {
  const sample: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 2, outputFrame: 48 };
  const witness: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 6.625 };
  const observations: IAutoMovieInspectionDiagnostics.IAudit = reduceInspectionEpisodes([{
    scope: "wide",
    time: sample,
    coverage: [{ ...obligation, success: true }],
    findings: [{ ...present, witness: { ...present.witness, time: witness } }],
  }]);
  const [episode] = observations.episodes;
  assert.ok(episode !== undefined);
  assert.deepEqual([episode.first.time, episode.worst.time], [witness, witness]);
  assert.deepEqual([episode.firstSample, episode.last], [sample, sample]);
  assert.deepEqual(
    selectInspectionDiagnostics({ observations, paths: ["dancer"] })
      .coverage.map(({ status }) => status),
    ["checked-with-findings"],
  );
});
