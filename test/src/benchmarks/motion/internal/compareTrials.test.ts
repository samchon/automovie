import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { compareSessions } from "./compareSessions.ts";
import { comparedFields } from "./comparedFields.ts";
import { compareTrials } from "./compareTrials.ts";
import { digest } from "./digest.ts";
import { groupCases } from "./groupCases.ts";
import { sessionMeasurements } from "./sessionMeasurements.ts";
import { sessionTrace } from "./sessionTrace.ts";

const input = { scene: "limb" };
const requests = [{ input, labels: ["cold", "undo"] }];
const workload = {
  exact: true,
  required: () => ["outputHash", "timing"],
  compare: (a: IMotionRow, b: IMotionRow) => compareSessions(a, b),
};
const read = (): never => assert.fail("The comparator requested a module");

function trial(
  version: "base" | "head",
  repeat: number,
  counted: boolean,
  last = 0,
): groupCases.ITrial {
  return {
    version,
    repeat,
    rows: ["cold", "undo"].map((label): IMotionRow => {
      const trace = sessionTrace();
      trace.record("input", input);
      trace.record("reader", {
        second: 2, side: "right", value: label === "undo" ? last : 0,
      });
      const answer = { value: 1 };
      const outputHash = digest(answer);
      return {
        workload: "sessions",
        case: label,
        input,
        inputHash: "same",
        outcome: "measured",
        outputHash,
        trace: trace.finish(answer, outputHash, {}),
        timing: { wallMs: 2, cpuMs: 1 },
        storeState: label === "cold" ? "cold" : "retained",
        setupMs: label === "cold" ? 1 : 0,
        throughDeliveryMs: 5,
        editInputMs: 1,
        observationMs: 1,
        sharedBytes: 0,
        sharedEntries: 0,
        stages: {
          publishMs: 0, materializeMs: 0, reportMs: 0, prepareMs: 1,
          firstReadMs: 0, furtherReadsMs: 0, storeMs: 0, restoreMs: 0,
          restoredPrepareMs: 0, restoredReadMs: 0, retainedReadMs: 0,
        },
        rss: 1024,
        processPeakRssBytes: 2048,
        sessionHeapDelta: { openBytes: -32, heldBytes: 0, closedBytes: -128 },
        ...(counted && { work: { solves: version === "base" ? 4 : 2 } }),
      };
    }),
  };
}

test("Compare like for like operation counts and reject absent observations", () => {
  const plans = [{ input, labels: ["first", "last"] }];
  const phase = { exact: true, required: () => ["outputHash"] };
  for (const repeats of [8, 16]) {
    const entries: groupCases.ITrial[] = [];
    for (let repeat = 1; repeat <= repeats; ++repeat)
      for (const version of ["head", "base"] as const)
        entries.push({
          version, repeat,
          rows: ["first", "last"].map((label) => ({
            workload: "query", case: label, input, outcome: "measured",
            inputHash: "input", outputHash: label,
            work: { visited: repeat, retained: version === "base" ? repeat : 0 },
          })),
        });
    const compare = (rows: groupCases.ITrial[]) => compareTrials(phase,
      groupCases("query", plans, rows, repeats, ["visited"]), undefined, false, read, true);
    for (const result of compare(entries)) {
      assert.equal(result.verdict.status, "equal");
      assert.equal(result.ratios["work.retained"]?.median, 0);
      assert.equal(result.columns["work.retained"]?.head?.samples, repeats);
    }
    for (const missing of ["base", "head", "both"]) {
      const damaged = entries.map((entry) =>
        entry.repeat === repeats && (missing === "both" || missing === entry.version)
          ? { ...entry, rows: [entry.rows[0]!, { ...entry.rows[1]!, work: { retained: 0 } }] }
          : entry);
      const results = compare(damaged);
      assert.equal(results[1]!.verdict.faults.filter((fault) => fault.includes("visited")).length,
        missing === "both" ? 2 : 1);
      for (const result of results) assert.deepEqual(result.ratios, {});
    }
    const reordered = groupCases("query", plans, entries, repeats, ["visited"]);
    reordered[0]!.repeats.head.reverse();
    const refusal = compareTrials(phase, reordered, undefined, false, read, true);
    assert.equal(refusal[0]!.verdict.status, "fault");
    assert.deepEqual(refusal[1]!.ratios, {});
  }
});

test("first touch divides one complete search by its link visits without adding nested spans", () => {
  const phase = { exact: true, required: () => ["search"] };
  const row: IMotionRow = {
    workload: "first-touch", input, inputHash: "input", outcome: "measured",
    search: { wallMs: 1890, cpuMs: 1000 }, links: 8, nested: { wallMs: 100 },
  };
  function judge(next: IMotionRow, failed = false) {
    const cases = groupCases("first-touch", [{ input, labels: [undefined] }], [
      { version: "base", repeat: 1, rows: [row] },
      { version: "head", repeat: 1, rows: [next] },
    ], 1);
    return compareTrials(phase, cases, undefined, failed, read)[0]!;
  }
  const { columns } = judge(row);
  assert.equal(columns["search.wallMs"]?.head?.median, 1890);
  assert.equal(columns["search.secondsPerCall"]?.head?.median, 0.23625);
  for (const links of [undefined, 0, 1.5, 7])
    assert.equal(judge({ ...row, links }).verdict.status, "fault");
  for (const search of [{ lowerBoundMs: 72.03 }, { wallMs: undefined, cpuMs: undefined },
    { wallMs: 72.03, cpuMs: 10, lowerBound: true }])
    assert.equal(judge({ ...row, search }).verdict.status, "fault");
  assert.deepEqual(judge({ ...row, search: { wallMs: 960000, cpuMs: 1000 } }, true).columns, {});
});

test("session accounting resolves one request label per measurement including unknown requests", () => {
  const measurements = sessionMeasurements();
  const row = trial("head", 1, false).rows[1]!;
  for (const size of [8, 16]) {
    let labels = 0;
    for (let i = 0; i < size; ++i) {
      const invalid = i === 0;
      const problems = measurements({
        ...row,
        get case() {
          ++labels;
          return invalid ? "unlisted" : "undo";
        },
      });
      assert.deepEqual(problems, invalid ? ["unknown session request"] : []);
    }
    assert.equal(labels, size);
  }
});

test("session accounting requires all stage times even when both processes omit the same one", () => {
  for (const mode of ["head", "both", "clean"] as const) {
    const cases = groupCases("sessions", requests, [
      trial("base", 1, true), trial("head", 1, true),
    ], 1);
    const controls = groupCases("sessions", requests, [
      trial("base", 1, false), trial("head", 1, false),
    ], 1);
    const last = (mode === "clean" ? controls : cases)[1]!;
    for (const row of mode === "both" ? [...last.base, ...last.head] : last.head) {
      const stages = row.stages as Record<string, number>;
      delete stages.prepareMs;
      const memory = row.sessionHeapDelta as Record<string, number>;
      delete memory.heldBytes;
    }
    const [first, second] = compareTrials(workload, cases, controls, false, read);
    assert.equal(first!.verdict.status, "equal");
    assert.deepEqual(first!.ratios, {});
    assert.equal(second!.verdict.status, "fault");
    assert.ok(second!.verdict.faults.includes(
      (mode === "clean" ? "head clean control" : "head, trial 1") +
        ": missing or invalid stages.prepareMs",
    ));
    assert.ok(second!.verdict.faults.includes(
      (mode === "clean" ? "head clean control" : "head, trial 1") +
        ": missing or invalid sessionHeapDelta.heldBytes",
    ));
  }
});

test("session accounting requires the retained heap reading and a complete close on the last request", () => {
  const check = (change: Partial<IMotionRow>) => {
    const item = trial("base", 1, false).rows[0]!;
    const closed = sessionTrace();
    const point = { second: 2, side: "right", value: 0 };
    closed.record("closed", { label: "fresh-a" });
    closed.record("closed", point);
    const samples = [{ label: "fresh-a", hash: digest([point.value]) }];
    const last = {
      ...item,
      case: "fresh-a", releaseMs: 0, throughReleaseMs: 5, closedReadMs: 0,
      closed: closed.finish(samples, digest(samples), {}),
    };
    const found = groupCases("sessions", [{ input, labels: ["fresh-a"] }], [
      { version: "base", repeat: 1, rows: [last] },
      { version: "head", repeat: 1, rows: [{ ...last, ...change }] },
    ], 1);
    return compareTrials(workload, found, undefined, false, read)[0]!;
  };
  assert.equal(check({}).verdict.status, "equal");
  for (const [change, field] of [
    [{ sessionHeapDelta: { openBytes: 0, closedBytes: 0 } }, "sessionHeapDelta.heldBytes"],
    [{ sessionHeapDelta: { openBytes: 0, heldBytes: Infinity, closedBytes: 0 } }, "sessionHeapDelta.heldBytes"],
    [{ closedReadMs: Number.NaN }, "closedReadMs"],
    [{ releaseMs: -1 }, "releaseMs"],
    [{ processPeakRssBytes: Infinity }, "processPeakRssBytes"],
  ] as const) {
    const result = check(change);
    assert.ok(result.verdict.faults.includes("head, trial 1: missing or invalid " + field));
    assert.deepEqual(result.columns, {});
  }
});

test("session accounting checks the separate setup of a cold kinematics trial", () => {
  const scene = { scene: "squat" };
  const trace = sessionTrace();
  trace.record("input", scene);
  const answer = { value: 1 };
  const outputHash = digest(answer);
  const cold: IMotionRow = {
    workload: "sessions", case: "cold", input: scene, inputHash: digest(scene),
    outcome: "measured", storeState: "cold", outputHash,
    trace: trace.finish(answer, outputHash, {}),
    timing: { wallMs: 1, cpuMs: 1 }, setupMs: 2, throughDeliveryMs: 3,
    rss: 1024, processPeakRssBytes: 2048,
    setup: { cpuMs: 1, wallMs: 2 }, openBytes: -32,
  };
  const check = (change: Partial<IMotionRow>) => {
    const found = groupCases("sessions", [{ input: scene, labels: ["cold"] }], [
      { version: "base", repeat: 1, rows: [cold] },
      { version: "head", repeat: 1, rows: [{ ...cold, ...change }] },
    ], 1);
    return compareTrials(workload, found, undefined, false, read)[0]!;
  };
  assert.equal(check({}).verdict.status, "equal");
  assert.ok(check({ setup: { wallMs: 2 } }).verdict.faults.includes(
    "head, trial 1: missing or invalid setup.cpuMs",
  ));
  assert.ok(check({ storeState: "retained" }).verdict.faults.includes(
    "head, trial 1: expected an independent cold trial",
  ));
});

test("formation controls check both deliveries before reporting any counted work", () => {
  const plan = [{ input: { count: "12", variant: "step" }, labels: [undefined] }];
  const phases = { exact: true, required: () => ["inputHash", "outputHash", "deliveryHash"] };
  function pair(counted: boolean) {
    return groupCases("formations", plan, (["base", "head"] as const).map((version) => ({
      version,
      repeat: 1,
      rows: [{
        workload: "formations",
        input: plan[0]!.input,
        outcome: "measured" as const,
        inputHash: "scene",
        outputHash: "matrices",
        deliveryHash: "uploaded",
        expectedDeliveryHash: "uploaded",
        findings: [{ path: "slot", expected: "visible" }],
        deliveredSample: {
          frames: 181, budgetMs: 1000 / 60, missedFrames: counted ? 2 : 0,
          wallMs: counted ? 100 : 12, cpuMs: counted ? 90 : 9,
          heapUsedAfterBytes: counted ? 4000 : 1000,
        },
        // The earlier revision writes on repeat. Its own control must too.
        repeatVersions: version === "base" ? 181 : 0,
        hostMatrixCopies: { retained: 0, peak: 768 },
        ...(counted && { work: { writes: version === "base" ? 182 : 1 } }),
      }],
    })), 1);
  }
  const check = (cases: groupCases.ICase[], controls?: groupCases.ICase[]) =>
    compareTrials(phases, cases, controls, false, read, true)[0]!;
  const counted = pair(true);
  const clean = pair(false);
  const ok = check(counted, clean);
  assert.deepEqual(ok.verdict, { status: "equal", faults: [] });
  assert.equal(ok.ratios["work.writes"]?.median, 1 / 182);
  assert.equal(ok.columns["deliveredSample.missedFrames"], undefined);
  assert.equal(ok.columns["deliveredSample.frames"]?.head?.median, 181);
  assert.equal(compareTrials(phases, clean, undefined, false, read)[0]!
    .columns["deliveredSample.missedFrames"]?.head?.median, 0);
  assert.equal(check(counted).verdict.status, "fault");
  assert.equal(check(counted, counted).verdict.status, "fault");
  const lost = pair(true);
  lost[0]!.base[0] = { ...lost[0]!.base[0]!, outcome: "unsupported" };
  assert.equal(check(lost, clean).verdict.status, "fault");
  const invalid = pair(false);
  invalid[0]!.head[0] = { ...invalid[0]!.head[0]!, outputHash: undefined };
  assert.ok(check(counted, invalid).verdict.faults.includes(
    "clean formation control: a measured row has no outputHash",
  ));
  for (const [field, damaged] of Object.entries({
    deliveryHash: "wrong", outputHash: "wrong", findings: [], repeatVersions: 3,
    hostMatrixCopies: { retained: 64, peak: 768 },
    deliveredSample: { frames: 180, budgetMs: 1000 / 60, wallMs: 12, cpuMs: 9 },
  })) {
    const corrupt = pair(true);
    for (const side of ["base", "head"] as const)
      corrupt[0]![side][0] = { ...corrupt[0]![side][0]!, [field]: damaged };
    const result = check(corrupt, clean);
    for (const side of ["base", "head"])
      assert.ok(result.verdict.faults.includes(side + ", trial 1 against clean: " + field + " differs"));
    assert.deepEqual(result.ratios, {});
  }
});

test("formation controls accept runner probe metadata on counted rows and reject it on clean controls", () => {
  const plan = [{ input: { count: "12", variant: "turn" }, labels: [undefined] }];
  const phases = { exact: true, required: () => ["inputHash", "outputHash", "deliveryHash"] };
  function pair(counted: boolean, marked?: unknown) {
    return groupCases("formations", plan, (["base", "head"] as const).map((version) => ({
      version,
      repeat: 1,
      rows: [{
        workload: "formations",
        input: plan[0]!.input,
        outcome: "measured" as const,
        inputHash: "scene",
        outputHash: "matrices",
        deliveryHash: "uploaded",
        expectedDeliveryHash: "uploaded",
        findings: [],
        repeatVersions: version === "base" ? 181 : 0,
        ...(counted && { work: { writes: version === "base" ? 182 : 1 } }),
        ...(marked !== undefined && { marked }),
      }],
    })), 1);
  }
  const clean = pair(false);
  const markedCounted = pair(true, { formations: true });
  const ok = compareTrials(phases, markedCounted, clean, false, read, true)[0]!;
  assert.deepEqual(ok.verdict, { status: "equal", faults: [] });
  assert.equal(ok.ratios["work.writes"]?.median, 1 / 182);

  const markedClean = pair(false, { formations: true });
  const badClean = compareTrials(phases, markedCounted, markedClean, false, read, true)[0]!;
  assert.equal(badClean.verdict.status, "fault");
  for (const side of ["base", "head"])
    assert.ok(badClean.verdict.faults.some((fault) =>
      fault.startsWith(side + ", trial 1 against clean") && fault.includes("marked")));

  const wrongMarker = pair(true, { formations: false });
  const badMarker = compareTrials(phases, wrongMarker, clean, false, read, true)[0]!;
  assert.equal(badMarker.verdict.status, "fault");
  for (const side of ["base", "head"])
    assert.ok(badMarker.verdict.faults.some((fault) =>
      fault.startsWith(side + ", trial 1 against clean") && fault.includes("marked")));
});

test("requested frame counters cannot disappear from both revisions", () => {
  const cases = groupCases("formations", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ].map((one) => ({
    ...one,
    rows: one.rows.map((row) => ({ ...row, workload: "formations" })),
  })), 1);
  const frames = { exact: true, required: () => ["outputHash", "timing"] };
  const clean = compareTrials(frames, cases, undefined, false, read, false);
  assert.ok(clean.every(({ verdict }) => verdict.status === "equal"));
  const counted = compareTrials(frames, cases, undefined, false, read, true);
  for (const found of counted) {
    assert.equal(found.verdict.status, "fault");
    assert.deepEqual(found.ratios, {});
    for (const side of ["base", "head"])
      assert.ok(found.verdict.faults.includes(side + ", trial 1 has no work record for the requested counts"));
  }
});

test("session accounting keeps a clean control out of the paired count samples", () => {
  const controls = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true), trial("head", 1, true),
    trial("head", 2, true), trial("base", 2, true),
  ], 2);
  const compared = compareTrials(workload, cases, controls, false, read);
  assert.equal(compared.length, 2);
  for (const result of compared) {
    assert.deepEqual(result.verdict, { status: "equal", faults: [] });
    assert.equal(result.columns["work.solves"]?.head?.samples, 2);
    assert.equal(result.ratios["work.solves"]?.median, 0.5);
    assert.equal(result.ratios["timing.wallMs"], undefined);
  }
});

test("session accounting detects the same instrumented change on both revisions at undo", () => {
  const controls = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true, -0), trial("head", 1, true, -0),
  ], 1);
  const [cold, undo] = compareTrials(workload, cases, controls, false, read);
  assert.equal(cold!.verdict.status, "equal");
  assert.equal(undo!.verdict.status, "fault");
  for (const side of ["base", "head"])
    assert.ok(undo!.verdict.faults.some((problem) =>
      problem.startsWith(side + ", trial 1 against clean") && problem.includes("reader[0]")));
  assert.deepEqual(cold!.ratios, {});
  assert.deepEqual(undo!.ratios, {});
  assert.deepEqual(cases[1]!.faults, []);
});

test("a changed answer on a later repeat names its revision and repeat before comparing revisions", () => {
  const controls = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true), trial("head", 1, true),
    trial("head", 2, true, 9), trial("base", 2, true),
  ], 2);
  const result = compareTrials(workload, cases, controls, false, read);
  const faults = result[1]!.verdict.faults;
  assert.match(faults[0]!, /^head, trial 2 against clean/u);
  assert.ok(faults[0]!.includes('"scene":"limb"'));
  assert.ok(faults[0]!.includes('"request":"undo"'));
  assert.ok(faults[0]!.includes('"second":2'));
  assert.ok(faults[0]!.includes('"side":"right"'));
  assert.ok(faults[0]!.includes("reader[0].value [0,9]"));
  assert.ok(faults.every((fault) => !fault.startsWith("base, trial")));
});

test("session accounting withholds comparisons for a missing control or failed process", () => {
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true), trial("head", 1, true),
  ], 1);
  const controls = groupCases("sessions", requests, [trial("base", 1, false)], 1);
  const missing = compareTrials(workload, cases, controls, false, read);
  assert.ok(missing.every(({ verdict }) => verdict.status === "fault"));
  assert.ok(missing.every(({ ratios }) => Object.keys(ratios).length === 0));
  const timed = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const failed = compareTrials(workload, timed, undefined, true, read);
  assert.ok(failed.every(({ ratios }) => Object.keys(ratios).length === 0));
  const paired = compareTrials(workload, timed, undefined, false, read);
  assert.equal(paired[1]!.ratios["timing.wallMs"]?.samples, 1);
  const unguarded = compareTrials(workload, cases, undefined, false, read);
  assert.ok(unguarded.every(({ verdict }) => verdict.status === "fault"));
});

test("a lost clean process leaves the other revision's incorrect reads visible", () => {
  const controls = groupCases("sessions", requests, [trial("head", 1, false)], 1);
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true), trial("head", 1, true, 3),
  ], 1);
  const result = compareTrials(workload, cases, controls, false, read);
  const faults = result[1]!.verdict.faults;
  assert.ok(faults.includes("base requires one clean session control"));
  assert.ok(faults.some((fault) =>
    fault.startsWith("head, trial 1 against clean") && fault.includes("reader[0]")));
  assert.deepEqual(result[0]!.ratios, {});
});

test("a damaged session witness leaves later comparisons available and suppresses all ratios", () => {
  const control = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const cases = groupCases("sessions", requests, [
    trial("base", 1, true), trial("head", 1, true),
  ], 1);
  const cold = cases[0]!;
  cold.head[0] = { ...cold.head[0]!, trace: { witness: "broken" } };
  const [first, second] = compareTrials(workload, cases, control, false, read);
  assert.equal(first!.verdict.status, "fault");
  assert.match(first!.verdict.faults[0]!, /^head, trial 1 against clean/u);
  assert.ok(first!.verdict.faults.some((problem) => problem.startsWith("comparison failed")));
  assert.equal(second!.verdict.status, "equal");
  assert.deepEqual(second!.ratios, {});
});

test("matched timings require the same store state and actual witnesses on both versions", () => {
  const clean = groupCases("sessions", requests, [
    trial("base", 1, false), trial("head", 1, false),
  ], 1);
  const cases = clean.map((item) => ({
    ...item,
    base: item.base.map((row) => ({ ...row, storeState: "cold", trace: undefined })),
    head: item.head.map((row) => ({ ...row, storeState: "shared", trace: undefined })),
  }));
  const result = compareTrials(workload, cases, undefined, false, read);
  for (const { verdict, columns } of result) {
    assert.equal(verdict.status, "fault");
    assert.ok(verdict.faults.includes("head, trial 1 changed the session store state"));
    assert.ok(verdict.faults.includes("base, trial 1 has no session witness"));
    assert.ok(verdict.faults.includes("head, trial 1 has no session witness"));
    assert.deepEqual(columns, {});
  }
});

test("identical counting errors on both versions still differ from each version's clean result", () => {
  const plans = [{ input, labels: [undefined] }];
  const task = { exact: true, required: () => ["outputHash", "events"] };
  function pair(counted: boolean, findings: string[], found = 1) {
    return groupCases("overlap", plans, (["base", "head"] as const).map((version) => ({
      version, repeat: 1, rows: [{
        workload: "overlap", input, outcome: "measured" as const, inputHash: "i", outputHash: "o",
        events: [{ second: 1 }], found, findings, ...(counted && { work: { visits: 1 } }),
      }],
    })), 1);
  }
  const clean = pair(false, ["first", "second", "first"]);
  const ok = compareTrials(task, pair(true, ["first", "second", "first"]), clean, false, read);
  assert.equal(ok[0]!.verdict.status, "equal");
  const changed = compareTrials(task, pair(true, ["first", "second", "first"], 0), clean, false, read)[0]!;
  assert.deepEqual(changed.verdict.faults, [
    "base, trial 1 against clean: found differs", "head, trial 1 against clean: found differs",
  ]);
  assert.deepEqual(changed.ratios, {});
  for (const altered of [["first", "second"], ["first", "first", "second"]]) {
    const failed = compareTrials(task, pair(true, altered), clean, false, read)[0]!;
    assert.deepEqual(failed.verdict.faults, [
      "base, trial 1 against clean: findings differs", "head, trial 1 against clean: findings differs",
    ]);
    assert.deepEqual(failed.ratios, {});
  }
});

test("profile and count controls retain the search reference, contacts and workload-specific hashes", () => {
  const clean: IMotionRow = {
    workload: "first-touch", input, outcome: "measured", links: 3, reference: 0.75, margin: 0.01,
  };
  const fields = comparedFields(clean, { ...clean, contactHash: "later", work: { visits: 3 } });
  for (const name of ["links", "reference", "margin", "contactHash", "events", "findings"])
    assert.ok(fields.has(name), name);
  for (const name of ["work", "timing", "search"]) assert.ok(!fields.has(name), name);
});

test("formation comparisons keep the old and new roles while bounding repeat comparisons", () => {
  for (const size of [8, 16]) {
    const plans = [{ input, labels: [undefined] }];
    const trials = Array.from({ length: size }, (_, i) =>
      (["head", "base"] as const).map((version) => ({
        version, repeat: i + 1,
        rows: [{ workload: "formations", input, inputHash: "request", outcome: "measured" as const,
          role: version, ordinal: i, buffers: version === "head" && i === size - 1 ? 2 : 1 }],
      }))).flat();
    const cases = groupCases("formations", plans, trials, size);
    let calls = 0;
    const result = compareTrials({
      comparesByEquality: true,
      required: () => ["buffers"],
      compare(base, head) {
        ++calls;
        assert.equal(base.role, "base");
        assert.equal(head.role, "head");
        return base.buffers === head.buffers ? [] : ["buffer mismatch"];
      },
    }, cases, undefined, false, read)[0]!;
    assert.deepEqual(result.verdict.faults, ["buffer mismatch"]);
    assert.equal(calls, 2 * size - 1);
    const pairwise = compareTrials({
      required: () => ["buffers"],
      compare: (base, head) => base.ordinal === size - 1 && head.ordinal === size - 1
        ? ["last pair differs"] : [],
    }, cases, undefined, false, read)[0]!;
    assert.deepEqual(pairwise.verdict.faults, ["last pair differs"]);
    assert.deepEqual(result.ratios, {});
  }
});
