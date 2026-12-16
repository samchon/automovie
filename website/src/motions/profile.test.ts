import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { type IProfileObserver, profilePlacements } from "../../build/profilePlacements";
import { interruptedProfile } from "../../build/profileRun.mjs";
import { type IProfileSummary, summarizeProfiles, summarizeTests } from "../../build/profileSummary.mjs";
import type { IProfileCheckpoint, IProfileResult, IProfileRow, IProfileTiming } from "../../build/profileTypes.mjs";

test("nested settlement probes preserve elapsed time, parent resumption and interrupted prefixes", () => {
  const checkpoints: IProfileCheckpoint[] = [];
  let now = 0;
  const { phase, completed } = profilePlacements((event) => checkpoints.push(event), () => now);
  const finish = phase("settlement", "a", "pickUp");
  now = 2;
  const replan = phase("replanning", "a", "pickUp");
  now = 4;
  const align = phase("alignment", "b", "stand");
  now = 8;
  align();
  now = 9;
  replan();
  now = 10;
  finish();
  assert.equal(completed.count, 0);
  assert.equal(completed.elapsedMs, 0);
  assert.deepEqual({ ...completed.phases }, {
    alignment: { count: 1, elapsedMs: 4, exclusiveMs: 4 },
    replanning: { count: 1, elapsedMs: 7, exclusiveMs: 3 },
    settlement: { count: 1, elapsedMs: 10, exclusiveMs: 3 },
  });
  assert.deepEqual(checkpoints.map((event) => event.phase), [
    "settlement", "replanning", "alignment", "replanning", "settlement", "settlement",
  ]);
  const deadline = new Error("timeout", { cause: "timeout" });
  const interrupted = interruptedProfile(deadline, 0, 15, undefined, checkpoints[3]);
  assert.deepEqual(interrupted.lastObserved, { placement: "a.pickUp", phase: "replanning", ageMs: 7 });
  assert.deepEqual(interrupted.placements?.phases, {
    alignment: { count: 1, elapsedMs: 4, exclusiveMs: 4 },
  });
  assert.equal(checkpoints[5]?.finished, true);
  const close = phase("proximity", "a", "walk");
  now = 20;
  close();
  assert.equal(checkpoints[5]?.completed.phases?.proximity, undefined);
  assert.equal(completed.phases?.proximity?.elapsedMs, 10);
});

test("nested alignment trials rank only their own time across placement boundaries", () => {
  let now = 0;
  const { phase, completed, observe } = profilePlacements(() => {}, () => now);
  const trial = phase("alignmentTrial", "a", "stand");
  const action: IAutoMoviePreparationHost.IAction = { type: "action", performer: "b", act: "look" };
  observe(action);
  now = 2;
  const inner = phase("alignmentTrial", "b", "look");
  now = 5;
  inner();
  observe({ ...action, milliseconds: 5 });
  now = 7;
  trial();
  assert.deepEqual(completed.phases?.alignmentTrial, { count: 2, elapsedMs: 10, exclusiveMs: 7 });
  const report = summarizeProfiles([{
    id: "scene:alignment", motions: ["stand", "look"], index: 0, total: 1, revision: "local",
    status: "refused", elapsedMs: 7, timing: null, placements: completed,
  }], "local");
  assert.ok(report.lines.includes("| scene:alignment | refused | alignmentTrial | 2 | 7.00 |"));
});

test("placement totals count nested intervals once and preserve the checkpoint prefix", (): void => {
  const checkpoints: IProfileCheckpoint[] = [];
  const { observe, completed }: IProfileObserver = profilePlacements(
    (event: IProfileCheckpoint): number => checkpoints.push(event),
  );
  const outer: IAutoMoviePreparationHost.IAction = { type: "action", performer: "a", act: "carry" };
  const inner: IAutoMoviePreparationHost.IAction = { type: "action", performer: "b", act: "hold" };
  observe(outer);
  observe(inner);
  observe({ ...inner, milliseconds: 9 });
  observe({ ...outer, milliseconds: 10 });
  observe(inner);
  observe({ ...inner, milliseconds: 4 });
  assert.equal(checkpoints[0]!.placement, "a.carry");
  assert.equal(checkpoints[0]!.completed.count, 0);
  assert.equal(checkpoints.length, 2);
  assert.equal(checkpoints[1]!.placement, "b.hold");
  assert.equal(checkpoints[1]!.completed.count, 1);
  assert.equal(checkpoints[1]!.completed.elapsedMs, 10);
  assert.equal(checkpoints[1]!.completed.longest?.act, "carry");
  assert.equal(checkpoints[1]!.completed.longestExclusive?.act, "hold");
  assert.equal(completed.count, 2);
  assert.equal(completed.elapsedMs, 14);
  assert.equal(completed.longest?.act, "carry");
  assert.equal(completed.longest?.exclusiveMs, 1);
  assert.equal(completed.longestExclusive?.exclusiveMs, 9);
});

test("recursive placements charge only direct children and separate simultaneous takes", (): void => {
  const first: IProfileObserver = profilePlacements(() => {});
  const second: IProfileObserver = profilePlacements(() => {});
  const look: IAutoMoviePreparationHost.IAction = { type: "action", performer: "a", act: "look" };
  const pick: IAutoMoviePreparationHost.IAction = { type: "action", performer: "b", act: "pickUp" };
  first.observe(look);
  second.observe(look);
  first.observe(pick);
  first.observe(pick);
  first.observe({ ...pick, milliseconds: 3 });
  first.observe({ ...pick, milliseconds: 10 });
  second.observe({ ...look, milliseconds: 40 });
  first.observe(pick);
  first.observe({ ...pick, milliseconds: 4 });
  first.observe({ ...look, milliseconds: 16 });
  assert.equal(second.completed.longestExclusive?.exclusiveMs, 40);
  assert.equal(first.completed.longest?.exclusiveMs, 2);
  assert.equal(first.completed.longestExclusive?.performer, "b");
  assert.equal(first.completed.longestExclusive?.exclusiveMs, 7);
  const report: IProfileSummary = summarizeProfiles([{
    id: "scene:nested", motions: ["look", "pickUp"], index: 0, total: 1, revision: "local",
    status: "refused", elapsedMs: 18, timing: null, placements: first.completed,
  }], "local");
  assert.ok(report.lines.includes("| scene:nested | refused | a.look | 16.00 | 2.00 | b.pickUp | 7.00 | 1 | 16.00 |"));
});

test("a placement checkpoint leaves the case and stage clocks intact on timeout", (): void => {
  const row: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), 10, 130,
    { stage: "preparation", enteredMs: 20 },
    { placement: "a.carry", observedMs: 80, completed: { count: 3, elapsedMs: 17 } },
  );
  assert.equal(row.status, "timeout");
  assert.equal(row.elapsedMs, 120);
  assert.equal(row.stoppedIn, "preparation");
  assert.equal(row.stageElapsedMs, 110);
  assert.equal(row.lastObserved?.placement, "a.carry");
  assert.equal(row.lastObserved?.ageMs, 50);
  assert.equal(row.placements?.count, 3);
  const failed: IProfileResult = interruptedProfile(new Error("exit"), 10, 15, undefined, undefined);
  assert.equal(failed.status, "error");
  assert.equal(failed.lastObserved, undefined);
});

test("a blocked second placement preserves the short first interval at the deadline", (): void => {
  const checkpoints: IProfileCheckpoint[] = [];
  const { observe }: IProfileObserver = profilePlacements(
    (event: IProfileCheckpoint): number => checkpoints.push(event),
  );
  const first: IAutoMoviePreparationHost.IAction = { type: "action", performer: "a", act: "stand" };
  observe(first);
  observe({ ...first, milliseconds: 100 });
  observe({ type: "action", performer: "a", act: "reach" });
  const latest: IProfileCheckpoint = checkpoints[checkpoints.length - 1]!;
  const stopped: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), latest.observedMs - 100, latest.observedMs + 119900,
    { stage: "preparation", enteredMs: latest.observedMs - 100 }, latest,
  );
  assert.equal(stopped.lastObserved?.placement, "a.reach");
  assert.equal(stopped.placements?.count, 1);
  assert.equal(stopped.placements?.elapsedMs, 100);
  assert.equal(stopped.placements?.longestExclusive?.act, "stand");
});

test("profile coverage, film overruns and failure costs are independent", (): void => {
  const timing: IProfileTiming = {
    preparationMs: 100, samplingMs: 100, packingMs: 0, durationSeconds: 10,
    frames: 241, msPerFrame: 100 / 241, preparationToFilm: 0.01,
  };
  const single: IProfileRow = {
    id: "scene:short", motions: ["stand"], index: 0, total: 1, revision: "local",
    status: "measured", elapsedMs: 200, timing,
  };
  function report(rows: IProfileRow[]): IProfileSummary {
    return summarizeProfiles(rows, "local");
  }
  assert.equal(report([single]).status, 0);
  const grouped: IProfileSummary = report([5000, 5010, 20].map((preparationMs: number, index: number): IProfileRow => ({
    ...single, total: 3, id: "trial:" + index, index, timing: { ...timing, preparationMs },
  })));
  assert.ok(grouped.lines.join("\n").includes("| trial | measured | 3 | 5000.00 | 5010.00 | 5010.00 | 2 |"));
  const ranked: IProfileSummary = report(Array.from({ length: 101 }, (_: unknown, index: number): IProfileRow => ({
    ...single, total: 101, id: "scene:" + index, index,
    timing: index === 0 ? { ...timing, preparationMs: 50 } : timing,
  })));
  assert.ok(ranked.lines.join("\n").includes("Completed preparation 10.05 s, top 20 took 2.00 s, top 100 took 10.00 s"));
  const cost: IProfileSummary = report([
    { ...single, total: 4 },
    { ...single, total: 4, index: 1, id: "trial:late", status: "slow", timing: { ...timing, preparationMs: 1400, packingMs: 900, durationSeconds: 1 } },
    { ...single, total: 4, index: 2, id: "trial:refused", status: "refused", timing: null, elapsedMs: 2200 },
    { ...single, total: 4, index: 3, id: "trial:timeout", status: "timeout", timing: null, elapsedMs: 120000,
      lastObserved: { placement: "a.carry", ageMs: 123 } },
  ]);
  const output: string = cost.lines.join("\n");
  assert.equal(cost.status, 1);
  assert.ok(output.includes("Completed preparation 1.50 s, top 2 took 1.50 s"));
  assert.ok(output.includes("exceeded their film durations by 0.50 s"));
  assert.ok(output.includes("Refused takes consumed 2.20 s. Timed-out takes consumed 120.00 s."));
  assert.ok(output.includes("last observed a.carry 123.0 ms earlier"));
  assert.equal(report([{ ...single, status: "slow" }]).status, 1);
  assert.equal(report([{ ...single, total: 2 }]).status, 1);
  assert.throws((): IProfileSummary => report([single, single]), /Duplicate profile/);
  assert.throws((): IProfileSummary => report([{ ...single, revision: "foreign" }]));
  const missing: IProfileSummary = report([
    { ...single, total: 3, status: "missing", timing: null, motions: [], gap: "planned-scene" },
    { ...single, total: 3, index: 1, id: "missing:unstaged", motions: ["unstaged"], status: "missing", timing: null, gap: "unstaged-law" },
    { ...single, total: 3, index: 2, id: "missing:unbound", motions: ["unbound"], status: "missing", timing: null, gap: "fixture" },
  ]);
  assert.equal(missing.status, 1);
  const gaps: string = missing.lines.join("\n");
  assert.ok(gaps.includes("Scenes without takes 1. Motion names without fixtures 2."));
  assert.ok(gaps.includes("Planned scenes 1. Entity laws without standalone takes 1. Other motion fixtures needed 1."));
});

test("each incomplete case keeps the first finding and its final outcome, with one count per case", (): void => {
  const refused: IProfileRow = {
    id: "scene:handoff", index: 0, total: 4, revision: "local", motions: ["reach", "carry"],
    timing: null, elapsedMs: 20, status: "refused", reason: "carry needs the dropped action",
    firstFinding: {
      performer: "a", act: "reach", instance: 2, kind: "reach", axis: "hands[1]",
      reason: "wrist outside range", value: 5.001, maximum: 5, unit: "degrees", filmTime: 0,
    },
    refusal: {
      performer: "a", act: "carry", instance: 1, kind: "dependency", axis: "entry",
      feasible: null, fix: "restore reach",
    },
  };
  const report = summarizeProfiles([
    refused,
    { ...refused, id: "trial:blocked", index: 1, status: "timeout", reason: "deadline",
      refusal: undefined, firstFinding: { kind: "reach", axis: "hands[7]", reason: "off target" },
      stoppedIn: "preparation", lastObserved: { placement: "a.hold", ageMs: 23 } },
    { ...refused, id: "trial:error", index: 2, status: "error", reason: "process exited",
      refusal: undefined, firstFinding: { reason: "no floor" } },
    { ...refused, id: "trial:solo", index: 3, firstFinding: undefined },
  ], "local");
  assert.equal(report.status, 1);
  assert.ok(report.lines.includes("- reach hands[] (2)"));
  assert.ok(report.lines.includes("- dependency entry (1)"));
  const handoff = report.lines.find((line) => line.startsWith("- scene:handoff "))!;
  assert.match(handoff, /a\.reach#2.*hands\[1\].*wrist outside range.*5\.001.*5 degrees.*0 s.*carry needs the dropped action/);
  assert.ok(report.lines.some((line) => /trial:blocked.*timeout.*preparation.*a\.hold.*hands\[7\].*off target.*deadline/.test(line)));
  assert.ok(report.lines.some((line) => /trial:error.*no floor.*process exited/.test(line)));
});

test("a short refusal and a missing fixture survive a long list of timeouts", (): void => {
  const rows = Array.from({ length: 30 }, (_, index): IProfileRow => ({
    id: "trial:" + index, index, total: 34, revision: "local", motions: ["hold"],
    status: "timeout", elapsedMs: 120000, timing: null, reason: "deadline",
  }));
  const report = summarizeProfiles([
    ...rows,
    { ...rows[0]!, index: 30, id: "trial:short", status: "refused", elapsedMs: 1, reason: "no grip" },
    { ...rows[0]!, index: 33, id: "missing:wait", status: "missing", elapsedMs: 0,
      gap: "fixture", reason: undefined, missing: "no staged trial" },
  ], "local");
  assert.equal(report.status, 1);
  assert.ok(report.lines.some((line) => /trial:short.*no grip/.test(line)));
  assert.ok(report.lines.some((line) => /missing:wait.*no staged trial/.test(line)));
  assert.ok(report.lines.includes("Missing inventory indices (zero-based) 31-32."));
});

test("a partial placement checkpoint cannot suppress a timeout diagnosis", (): void => {
  const report = summarizeProfiles([{
    id: "scene:partial", index: 0, total: 1, revision: "local", motions: ["hold"],
    status: "timeout", timing: null, elapsedMs: 13, reason: "deadline",
    placements: { count: 1, elapsedMs: 4,
      longest: { performer: "a", act: "hold", elapsedMs: 4, exclusiveMs: 3 } },
  }], "local");
  assert.ok(report.lines.includes("| scene:partial | timeout | a.hold | 4.00 | 3.00 | n/a | n/a | 1 | 4.00 |"));
  assert.ok(report.lines.some((line) => /scene:partial.*timeout.*deadline/.test(line)));
});

test("motion test costs rank all timed verdicts and retain untimed counts", (): void => {
  const lines: string[] = summarizeTests({
    testResults: [{
      name: "motions/src/pose.test.ts", status: "passed",
      assertionResults: [
        { fullName: "fast", status: "passed", duration: 2 },
        { fullName: "unavailable", status: "skipped", duration: null },
      ],
    }, {
      name: "motions/src/arm.test.ts", status: "failed",
      assertionResults: [{ fullName: "slow", status: "failed", duration: 12 }],
    }],
  });
  assert.ok(lines.includes("3 assertions in 2 files. 1 without a duration."));
  assert.deepEqual(lines.slice(-2), [
    "| 12.00 | failed | arm.test.ts | slow |",
    "| 2.00 | passed | pose.test.ts | fast |",
  ]);
});
