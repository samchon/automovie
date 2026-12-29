import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import type { Profiler } from "node:inspector/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { InputFailure } from "./InputFailure.ts";
import { compareRows } from "./compareRows.ts";
import { expandOverlay } from "./expandOverlay.ts";
import { groupCases } from "./groupCases.ts";
import { markCast } from "./markCast.ts";
import { markWorkload } from "./markWorkload.ts";
import { numbersOf } from "./numbersOf.ts";
import { planInputs } from "./planInputs.ts";
import { runInput } from "./runInput.ts";
import { summarizeCpuProfile } from "./summarizeCpuProfile.ts";

test("only counted garment fits, sessions and explicitly counted cast corrections mark their bundles", async () => {
  for (const name of ["cast", "garment-fit", "sessions"])
    assert.equal(await markWorkload(name, undefined, false), undefined);
  assert.equal(await markWorkload("cast", [], false), undefined);
  const sessions = await markWorkload("sessions", [], false);
  assert.ok(sessions);
  const query = "const { record, answer, borrowed } = find(request, frame, query, asked);";
  const marked = sessions.instrument("packages/compiler/src/internal/records/register.ts", query);
  assert.match(marked, /pose-input[\s\S]+find\(request[\s\S]+pose-answer/u);
  assert.match(marked, /pose-answer.*answer, version: asked\.version, serial: record\.serial, borrowed/u);
  assert.throws(sessions.finish, /Missing session/u);
  const path = "packages/kinematics/src/internal/span-correcting/correctSpans.ts";
  const source = "const looked = checkMovement(timed);";
  for (const counts of [[], ["stages"]]) {
    const fit = await markWorkload("garment-fit", counts, false);
    assert.ok(fit);
    assert.equal(fit.instrument(path, source), source);
    assert.throws(fit.finish);
  }
  const cast = await markWorkload("cast", [], true);
  assert.ok(cast);
  assert.match(cast.instrument(path, source), /castCheck\(checkMovement\)/u);
});

test("the loose comparison selects only its twelve paths and keeps later overrides", async () => {
  function comparePaths(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const paths = [
    ...["ILooseSiteTurns", "fitLooseSurface", "placeLooseSite", "sumPoints", "turnLooseCord",
      "turnLooseSite", "turningSpeedOfFit"].map((file) => `packages/geometry/src/internal/loose-site/${file}.ts`),
    "packages/geometry/src/internal/test/PUBLIC_OPERATIONS.ts",
    "packages/geometry/src/operations/AutoMovieGeometryLooseSiteOperations.ts",
    ...["gripEnd.test", "loadEnd", "turnEndSite"].map((file) =>
      `packages/physics/src/internal/loose-simulation/${file}.ts`),
  ];
  const plain = ["packages/geometry/src/", paths[0]!];
  assert.equal(await expandOverlay(plain), plain);
  for (const prefix of ["", "1624f00ae6:", "1624f00ae6^:"]) {
    const selected = await expandOverlay([plain[0]!, prefix + "@loose", plain[1]!]);
    assert.equal(selected.length, 14);
    assert.equal(selected[0], plain[0]);
    assert.equal(selected.at(-1), plain[1]);
    assert.deepEqual(selected.slice(1, -1).sort(comparePaths), paths.map((
      file,
    ) => prefix + file).sort(comparePaths));
  }
});

test("a pose sample counts once through recursion and only below the solver", () => {
  const root = new URL("../../../../../", pathToFileURL(__filename));
  const node = (
    id: number,
    file: string,
    functionName: string,
    ...children: number[]
  ): Profiler.ProfileNode => ({
    id,
    children,
    callFrame: {
      functionName,
      scriptId: "1",
      lineNumber: id,
      columnNumber: 0,
      url: new URL(`packages/kinematics/src/internal/pose-solve/${file}.ts`, root).href,
    },
  });
  const others = Array.from({ length: 64 }, (_, i) =>
    node(10 + i, "other", `other${i}`),
  );
  const nodes = [
    node(1, "root", "", 2, 6, 7, 8, ...others.map(({ id }) => id)),
    node(2, "solvePose", "solvePose", 3),
    node(3, "solvePose", "perform2", 4),
    node(4, "yieldRates", "yieldRates", 5),
    node(5, "yieldRates", "yieldRates", 9),
    node(6, "yieldRates", "yieldRates"),
    node(7, "other", "perform"),
    node(8, "solvePose", "perform"),
    node(9, "child", "work"),
    ...others,
  ];
  const summary = (samples: number[], timeDeltas: number[]) =>
    summarizeCpuProfile(
      { nodes, samples, timeDeltas, startTime: 0, endTime: 10000 },
      [fileURLToPath(root)],
    );
  const read = summary(
    [3, 4, 9, 9, 6, 7, 8, ...others.map(({ id }) => id)],
    [10, 1, 2, 3, 60, 70, 4, ...others.map(() => 100)],
  );
  assert.equal(read.stages.length, 60);
  assert.ok(read.stages.every(({ name }) => name.startsWith("other")));
  assert.deepEqual(read.pose, {
    solve: { samples: 5, us: 20 },
    rates: { samples: 3, us: 6 },
    share: 0.3,
  });
  assert.deepEqual(summary([3, 6], [10, 50]).pose, {
    solve: { samples: 1, us: 10 },
    rates: { samples: 0, us: null },
    share: null,
  });
  assert.deepEqual(summary([3, 9], [10, 0]).pose, {
    solve: { samples: 2, us: 10 },
    rates: { samples: 1, us: 0 },
    share: 0,
  });
  assert.deepEqual(summary([9], []).pose.rates, { samples: 1, us: null });
  assert.deepEqual(summary([6], [2]).pose.solve, { samples: 0, us: null });
});

test("only direct cast corrections get counters and only a renewed course skips a repair", () => {
  const root = "packages/kinematics/src/internal/";
  const check = root + "span-correcting/correctSpans.ts";
  const solves = root + "span-correcting/solveSpan.ts";
  const rounds = root + "leg-solving/runRounds.ts";
  const call = "const looked = checkMovement(timed);";
  const pair = "const a = solveSecond(timed, first);\nconst b = solveSecond(timed, last);";
  for (const renewals of [false, true]) {
    const { instrument, finish } = markCast();
    assert.equal(instrument(root + "leg-solving/playSteps.ts", call), call);
    assert.throws(finish, /Missing/u);
    assert.throws(() => instrument(check, call + call), /Unexpected/u);
    assert.throws(() => instrument(solves, pair + "solveSecond(timed, changed);"), /Other/u);
    assert.throws(() => instrument(rounds, "if (isRenewed) ++rounds;"), /Unknown/u);
    const marked = instrument(check, call);
    assert.ok(marked.startsWith("const looked = castCheck(checkMovement)(timed);"));
    assert.throws(() => instrument(check, marked));
    const knots = instrument(solves, pair);
    assert.equal(knots.split("castKnot(solveSecond)").length, 3);
    const counter = renewals ? "if (best.isRenewed !== true) ++rounds;" : "++rounds;";
    const counted = instrument(rounds, counter);
    if (renewals)
      assert.ok(counted.startsWith(counter + " else rounds = castRenewal(rounds);"));
    else assert.equal(counted, counter);
    assert.deepEqual(finish(), { renewals });
  }
});

test("correction samples distinguish the leg check and count a clearance under it in both paths", () => {
  const root = new URL("../../../../../", pathToFileURL(__filename));
  const node = (
    id: number,
    folder: string,
    name: string,
    ...children: number[]
  ): Profiler.ProfileNode => ({
    id,
    children,
    callFrame: {
      functionName: name + "2",
      scriptId: "1",
      lineNumber: id,
      columnNumber: 0,
      url: new URL(`packages/kinematics/src/internal/${folder}/${name}.ts`, root).href,
    },
  });
  const nodes = [
    node(1, "span-correcting", "correctSpans", 2, 3, 4),
    node(2, "target-solving", "solveSecond"),
    node(3, "least-work", "checkMovement"),
    node(4, "leg-solving", "checkMovement", 5),
    node(5, "clearance-measuring", "measureClearances"),
    node(6, "leg-solving", "checkMovement", 7),
    node(7, "target-solving", "solveSecond"),
    node(8, "clearance-measuring", "measureClearances"),
    node(9, "different", "correctSpans", 1, 6, 8),
  ];
  const result = summarizeCpuProfile(
    {
      nodes,
      samples: [1, 2, 3, 4, 5, 6, 7, 8],
      timeDeltas: [1, 2, 4, 8, 16, 32, 64, 128],
      startTime: 0,
      endTime: 255,
    },
    [fileURLToPath(root)],
  );
  assert.deepEqual(result.corrections, {
    total: { samples: 5, us: 31 },
    knots: { samples: 1, us: 2 },
    checks: { samples: 2, us: 24 },
  });
  assert.deepEqual(result.clearances, { samples: 2, us: 144 });
});

const row: IMotionRow = {
  workload: "query",
  input: { size: "1" },
  outcome: "measured",
  inputHash: "one",
};
const event = { name: "pose", entry: "start", revision: 0 };

/** Three deferred reports, with setup and teardown work outside their requests. */
const query: IMotionWorkload = {
  name: row.workload,
  inputs: [{ size: ["1"] }],
  cases: () => ["cold", "repeat", "empty"],
  load: () => undefined,
  required: () => [],
  async run(_, { observe, workSinceLast, report }) {
    observe?.({ ...event, type: "verify" });
    workSinceLast?.();
    observe?.({ ...event, type: "execute" });
    const cold = workSinceLast?.();
    observe?.({ ...event, type: "reuse" });
    observe?.({ ...event, type: "reuse" });
    const repeat = workSinceLast?.();
    const empty = workSinceLast?.();
    observe?.({ ...event, type: "evict" });
    report({ ...row, case: "cold", work: cold });
    report({ ...row, case: "repeat", work: repeat });
    report({ ...row, case: "empty", work: empty });
  },
};

test("an interrupted compiler-only phase saves counts before and after a synchronous stall", async () => {
  let clock = 0;
  const checkpoints: unknown[] = [];
  await assert.rejects(runInput({
    ...query,
    async run(_, { progress, observe }) {
      progress?.("edit.compile");
      observe?.({ ...event, type: "execute" });
      clock += 1000;
      observe?.({ ...event, type: "reuse" });
      assert.deepEqual(checkpoints.at(-1), ["edit.compile", { "pose.execute": 1, "pose.reuse": 1 }]);
      observe?.({ ...event, type: "reuse" });
      throw new Error("interrupted");
    },
  }, undefined, planInputs(query, [])[0]!, 307, [], () => assert.fail(),
  (error) => assert.fail(error), undefined, (phase, totals) => checkpoints.push([phase, totals]), () => clock),
  /interrupted/u);
  assert.equal(checkpoints.length, 3);
  assert.deepEqual(checkpoints.at(-1), ["edit.compile", { "pose.execute": 1, "pose.reuse": 2 }]);
});

test("a cast checkpoint survives an interrupted request without publishing a final row", async () => {
  const checkpoints: unknown[] = [];
  const rows: IMotionRow[] = [];
  const probe = channel("automovie.benchmark.owner");
  await assert.rejects(runInput({
    ...query,
    async run(_, { progress, observe, report }) {
      progress?.("firstPrepare.compile");
      observe?.({ ...event, type: "execute" });
      probe.publish({ name: "pose.solve", amount: 3 });
      report({ ...row, case: "cold" });
      progress?.("repeatPrepare.compile");
      observe?.({ ...event, type: "reuse" });
      progress?.("edit.compile");
      throw new Error("interrupted");
    },
  }, undefined, planInputs(query, [])[0]!, 307, [], (value) => rows.push(value),
  (error) => assert.fail(error), undefined, (phase, totals) => checkpoints.push([phase, totals])),
  /interrupted/u);
  assert.deepEqual(rows, []);
  assert.deepEqual(checkpoints, [
    ["firstPrepare.compile", {}],
    ["repeatPrepare.compile", { "pose.execute": 1, "pose.solve": 3 }],
    ["edit.compile", { "pose.execute": 1, "pose.reuse": 1, "pose.solve": 3 }],
  ]);
});

test("the runner charges deferred work once and checks each requested count per case", async () => {
  const rows: IMotionRow[] = [];
  const faults: string[] = [];
  const total = await runInput(
    query, undefined, planInputs(query, [])[0]!, 307, ["pose.execute"],
    (one) => rows.push(one),
    (error, label) => faults.push(`${label} ${error.message}`),
  );
  assert.deepEqual(rows.map((one) => one.work), [
    { "pose.execute": 1 }, { "pose.reuse": 2 }, {},
  ]);
  assert.deepEqual(total, { "pose.execute": 1, "pose.reuse": 2, "pose.verify": 1, "pose.evict": 1 });
  assert.deepEqual(faults, [
    "repeat The count pose.execute never fired", "empty The count pose.execute never fired",
  ]);
});

test("immediate rows consume the interval since the last report only when counting", async () => {
  const inputs = planInputs(query, ["size=32,64"]);
  const rows: IMotionRow[] = [];
  const workload: IMotionWorkload = {
    ...query,
    async run(_, { input, observe, workSinceLast, report }) {
      assert.equal(!!observe, input.size === "32");
      assert.equal(!!workSinceLast, !!observe);
      for (const label of ["cold", "repeat", "empty"]) {
        if (label !== "empty") observe?.({ ...event, type: "execute" });
        report({ ...row, case: label });
      }
    },
  };
  for (const plan of inputs)
    await runInput(workload, undefined, plan, 307, plan.input.size === "32" ? [] : undefined,
      (one) => rows.push(one), (err) => assert.fail(err));
  assert.deepEqual(rows.map((one) => one.work), [
    { "pose.execute": 1 }, { "pose.execute": 1 }, {}, undefined, undefined, undefined,
  ]);
  assert.deepEqual(rows.map((one) => one.input.size), ["32", "32", "32", "64", "64", "64"]);
});

test("an earlier report cannot hide missing cases, a duplicate, a reorder or a throw", async () => {
  const run = (cases: string[]) =>
    runInput(
      {
        ...query,
        async run(_, { report }) {
          for (const label of cases) {
            if (label === "throw") throw new Error("lost reader");
            report({ ...row, case: label });
          }
        },
      },
      undefined,
      planInputs(query, [])[0]!,
      307,
      undefined,
      () => {},
      (err) => assert.fail(err),
    );
  await assert.rejects(run([]), /no rows/u);
  await assert.rejects(run(["cold"]), /Missing cases repeat, empty/u);
  await assert.rejects(run(["cold", "cold"]), /Duplicate case cold/u);
  await assert.rejects(run(["cold", "empty"]), /Unexpected case empty/u);
  await assert.rejects(run(["cold", "throw"]), /lost reader/u);
});

test.each(["request", "teardown"])("a failed %s keeps the request history without publishing any result", async (
  phase,
) => {
  const published: IMotionRow[] = [];
  await assert.rejects(runInput({
    ...query,
    async run(_, { enter, observe }) {
      enter?.("cold");
      observe?.({ ...event, type: "execute" });
      enter?.("repeat");
      if (phase === "request") throw new Error("reader failed");
      enter?.("empty");
      enter?.(null);
      throw new Error("close failed");
    },
  }, undefined, planInputs(query, [])[0]!, 307, [], (one) => published.push(one), (
    err,
  ) => assert.fail(err)),
  (error: unknown) => {
    assert.ok(error instanceof InputFailure);
    assert.equal(error.message, phase === "request" ? "reader failed" : "close failed");
    assert.deepEqual(error.progress, {
      phase, case: phase === "request" ? "repeat" : undefined,
      reached: phase === "request" ? ["cold", "repeat"] : ["cold", "repeat", "empty"],
      reported: [], unreached: phase === "request" ? ["empty"] : [],
      totalWork: { "pose.execute": 1 },
    });
    return true;
  });
  assert.deepEqual(published, []);
});

test("the comparison retains a case missing on both versions and counts each trial separately", () => {
  const plans = planInputs({ inputs: [{ size: ["1", "2"] }] }, []);
  const [first, missing] = groupCases(
    "query",
    plans,
    [
      { version: "head", repeat: 2, rows: [row, row] },
      { version: "base", repeat: 1, rows: [row] },
      { version: "base", repeat: 2, rows: [row] },
      { version: "head", repeat: 1, rows: [] },
    ],
    2,
  );
  assert.equal(first!.base.length, 2);
  assert.equal(first!.head.length, 2);
  assert.deepEqual(first!.faults, [
    "head, trial 2 has an unexpected row at 2",
    "head, trial 1 reported the case 0 times",
    "head, trial 2 reported the case 2 times",
  ]);
  assert.equal(missing!.label, "2");
  assert.deepEqual(missing!.faults, [
    "base, trial 1 reported the case 0 times",
    "base, trial 2 reported the case 0 times",
    "head, trial 1 reported the case 0 times",
    "head, trial 2 reported the case 0 times",
  ]);
});

test("both versions owe every measured field and an exact trial owes repeated findings in order", () => {
  const base = { ...row, findings: ["a", "b", "a"] };
  const judge = (head: IMotionRow, exact = true, older: IMotionRow = base) =>
    compareRows({ required: query.required, exact }, [older], [head], () =>
      assert.fail(),
    );
  assert.equal(judge(structuredClone(base)).status, "equal");
  assert.deepEqual(judge({ ...base, bytes: 1 }).faults, [
    "a measured row has no bytes",
  ]);
  assert.deepEqual(judge({ ...row, findings: ["a", "a", "b"] }).faults, [
    "ordered findings differ",
  ]);
  assert.deepEqual(judge({ ...row, findings: ["a", "b"] }).faults, [
    "ordered findings differ",
  ]);
  assert.equal(judge({ ...row, findings: ["a"] }, false).status, "equal");
  assert.equal(judge({ ...row, findings: ["c"] }, false).status, "fault");
  assert.equal(
    judge(row, false, { ...row, outcome: "refused" }).status,
    "gained",
  );
});

test("counted requests keep their verdict and calls but contribute no timings to either summary", () => {
  const timed = {
    ...row,
    firstInspectMs: 2,
    timing: { wallMs: 3, cpuMs: 4 },
    sample: { frames: 5, p95Ms: 6 },
  };
  const counted = { ...timed, work: { "pose.execute": 1 }, calls: { query: 7 } };
  assert.deepEqual(Object.fromEntries(numbersOf(timed)), {
    firstInspectMs: 2,
    "timing.wallMs": 3,
    "timing.cpuMs": 4,
    "sample.frames": 5,
    "sample.p95Ms": 6,
  });
  assert.deepEqual(Object.fromEntries(numbersOf(counted)), {
    "sample.frames": 5,
    "work.pose.execute": 1,
    "calls.query": 7,
  });
  for (const one of [timed, counted]) {
    assert.equal(
      compareRows(query, [one], [one], () => assert.fail()).status,
      "equal",
    );
    assert.equal(
      compareRows(query, [one], [{ ...one, inputHash: "two" }], () => assert.fail()).status,
      "fault",
    );
  }
});

test("a missing counter fails its request and repeat even when hashes agree", () => {
  const plan = planInputs(
    { inputs: query.inputs, cases: () => ["first", "second"] },
    [],
  );
  const cases = ["first", "second"].map((label) => ({
    ...row,
    case: label,
    work: { "pose.execute": 1 },
  }));
  const groups = groupCases(
    "query",
    plan,
    [
      { version: "base", repeat: 1, rows: cases },
      { version: "head", repeat: 1, rows: cases },
      { version: "base", repeat: 2, rows: cases },
      {
        version: "head",
        repeat: 2,
        rows: [cases[0]!, { ...cases[1]!, work: { "pose.execute": 0 } }],
      },
    ],
    2,
    ["pose.execute"],
  );
  assert.deepEqual(
    groups.map(({ faults }) => faults),
    [[], ["head, trial 2 has no positive count for pose.execute"]],
  );
  for (const timing of [{}, { wallMs: 1 }, { wallMs: 1, cpuMs: -1 }]) {
    const failed = compareRows(
      { required: () => ["timing"] },
      [{ ...row, timing: { wallMs: 1, cpuMs: 1 } }],
      [{ ...row, timing }],
      () => assert.fail(),
    );
    assert.deepEqual(failed.faults, ["a measured row has no timing"]);
  }
});

test("session accounting rejects unknown or inherited names on every row, including a warm zero", async () => {
  const plan = planInputs(query, [])[0]!;
  const faults: string[] = [];
  const total = await runInput(query, undefined, plan, 307, ["unknown", "constructor"],
    () => {}, (error, label) => faults.push(label + " " + error.message));
  assert.equal(total?.["pose.execute"], 1);
  assert.deepEqual(faults, ["cold", "repeat", "empty"].flatMap(label =>
    ["unknown", "constructor"].map(name => label + " The count " + name + " never fired")));
});

test("session accounting counts work, current retained bytes and a high-water mark independently", async () => {
  const probe = channel("automovie.benchmark.owner");
  const workload: IMotionWorkload = {
    ...query,
    cases: () => ["first", "repeat"],
    async run(_, { report }) {
      for (const [label, bytes] of [["first", [4, 8, 3]], ["repeat", [2, 0]]] as const) {
        for (const amount of bytes) {
          probe.publish({ name: "calls" });
          probe.publish({ name: "peak", mode: "peak", amount });
          probe.publish({ name: "held", mode: "set", amount });
        }
        report({ case: label, outcome: "measured" });
      }
    },
  };
  const plan = planInputs(workload, [])[0]!;
  const reports: IMotionRow[] = [];
  const total = await runInput(workload, undefined, plan, 0, ["calls"],
    one => reports.push(one), error => assert.fail(error));
  assert.deepEqual(total, { calls: 5, peak: 8, held: 0 });
  assert.deepEqual(reports.map(one => one.work), [
    { calls: 3, held: 3, peak: 8 }, { calls: 2, held: 0, peak: 2 },
  ]);
  assert.equal(await runInput(workload, undefined, plan, 0, undefined,
    one => assert.equal(one.work, undefined), error => assert.fail(error)), undefined);
});

test("session accounting rejects undeclared repeats and duplicated plan labels", () => {
  const session = { ...row, workload: "sessions", case: "first" };
  const plans = [{ input: row.input, labels: ["first", "first"] }];
  const [cases] = groupCases("sessions", plans, [
    { version: "base", repeat: 1, rows: [session] },
    { version: "head", repeat: 1, rows: [session] },
    { version: "head", repeat: 2, rows: [session] },
  ], 1);
  assert.deepEqual(cases?.faults, ["duplicate requested case", "head, unexpected trial 2"]);
  for (const outcome of ["unsupported", "refused"] as const) {
    const result = compareRows(query, [{ ...session, outcome }], [session], () => assert.fail());
    assert.equal(result.status, "fault");
    assert.ok(result.faults.includes("the older session has no comparable measurement"));
  }
});

test("session accounting rejects a field held only by the old product on a later repeat", () => {
  const old = [{ ...row, resultHash: "kept" }, { ...row, resultHash: "kept", readerHash: "prior" }];
  const current = { ...row, resultHash: "kept" };
  for (const [left, right] of [[old, [current]], [[current], old]] as const)
    assert.deepEqual(compareRows(query, left, right, () => assert.fail()).faults, ["a measured row has no readerHash"]);
});

test("session accounting requires a positive integer event count in both the runner and the comparison", async () => {
  const required = ["pose.execute"];
  const plans = planInputs({ inputs: query.inputs }, []);
  for (const occurrences of [-1, 0, NaN, Infinity, 1.5, 1]) {
    const measured = { ...row, work: { "pose.execute": occurrences } };
    const faults: string[] = [];
    await runInput({
      ...query,
      async run(_, { report }) { report(measured); },
    }, undefined, plans[0]!, 307, required, () => {}, error => faults.push(error.message));
    const [found] = groupCases(query.name, plans, [
      { version: "base", repeat: 1, rows: [measured] },
      { version: "head", repeat: 1, rows: [measured] },
    ], 1, required);
    assert.equal(faults.length, occurrences === 1 ? 0 : 1);
    assert.equal(found?.faults.length, occurrences === 1 ? 0 : 2);
  }
});
