import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type { IAutoMovieMotionError } from "@automovie/interface";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanEveryday } from "@automovie/motions";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "vitest";

import { profilePlacements } from "./profilePlacements";
import { bundleProfile, interruptedProfile, runProfile } from "./profileRun.mjs";
import { evaluatedAgain, summarizeProfiles } from "./profileSummary.mjs";
import type {
  IProfileResult,
  IProfileRow,
  IProfileWorkCheckpoint,
  IProfileWorkCount,
} from "./profileTypes.mjs";
import { createProfileWork, profileField } from "./profileWork";

type Work = ReturnType<typeof createProfileWork>;

function finish(observer: Work, status: IProfileResult["status"] = "measured"): IProfileResult {
  const result: IProfileResult = { status, elapsedMs: 0, timing: null };
  observer.finish(result);
  return result;
}

function row(result: IProfileResult, operation: string): IProfileWorkCount {
  const found: IProfileWorkCount | undefined = result.work?.find((entry) => entry.operation === operation);
  assert.ok(found, `missing work row for ${operation}`);
  return found;
}

test("compiler execution observer counts execute, reuse, verify, evict and service bypasses without false repeats", (): void => {
  const work: Work = createProfileWork(() => {});
  const location = { file: "website/src/motions/profileWork.test.ts", line: 34, column: 5 };
  const declaration = AutoMovieArchetypeBox.create({
    location,
    id: "study-box",
    width: 0.43,
    height: 0.33,
    depth: 0.36,
    mass: 0.65,
  });

  // 1. Successful key repeated: each reused operation executes once before reuse.
  work.start("compiler:box-reuse");
  const compiler = new AutoMovieCompiler({ observe: work.observe });
  try {
    assert.equal(compiler.replace([declaration]).success, true);
    const first = compiler.model.product("study-box", { type: "solids" });
    assert.equal(first.success, true);
    const second = compiler.model.product("study-box", { type: "solids" });
    assert.equal(second.success, true);
  } finally {
    compiler.close();
  }
  const initial: IProfileResult = finish(work);
  const observed: IProfileWorkCount[] = (initial.work ?? []).filter((entry) => entry.consumer === "compiler");
  assert.ok(observed.length > 0, "compiler observer recorded work rows");
  const reused: IProfileWorkCount[] = observed.filter((entry) => entry.hits > 0);
  assert.ok(reused.length > 0, "repeated model product read recorded deterministic reuse hits");
  for (const entry of reused) {
    assert.equal(entry.unique, 1, `operation ${entry.operation} executed once before reuse`);
    assert.equal(entry.calls, entry.unique + entry.hits + (entry.verifies ?? 0) + entry.unclassified);
    assert.equal(evaluatedAgain(entry), 0);
  }
  const studyProduct: IProfileWorkCount = row(initial, "model.product");
  assert.equal(studyProduct.unique, 1);
  assert.equal(studyProduct.hits, 1);
  assert.equal(studyProduct.calls, 2);
  const studyBind: IProfileWorkCount = row(initial, "model.bind");
  assert.equal(studyBind.unique, 1);
  assert.equal(studyBind.hits, 0);
  assert.equal(studyBind.calls, 1);

  // 2. Missing key repeated: refusal executes once and is reused on repeat.
  work.start("compiler:box-missing-reuse");
  const missingCompiler = new AutoMovieCompiler({ observe: work.observe });
  try {
    assert.equal(missingCompiler.replace([declaration]).success, true);
    const missingFirst = missingCompiler.model.product("missing-box", { type: "solids" });
    assert.equal(missingFirst.success, false);
    const missingSecond = missingCompiler.model.product("missing-box", { type: "solids" });
    assert.equal(missingSecond.success, false);
  } finally {
    missingCompiler.close();
  }
  const missingResult: IProfileResult = finish(work);
  const missingProduct: IProfileWorkCount = row(missingResult, "model.product");
  assert.equal(missingProduct.unique, 1);
  assert.equal(missingProduct.hits, 1);
  assert.equal(missingProduct.calls, 2);
  assert.equal(evaluatedAgain(missingProduct), 0);
  const missingBind: IProfileWorkCount = row(missingResult, "model.bind");
  assert.equal(missingBind.unique, 1);
  assert.equal(missingBind.hits, 0);
  assert.equal(missingBind.calls, 1);

  // 3. Combined distinct keys in one operation bucket count 1 execute and 1 hit per distinct key.
  work.start("compiler:box-distinct-keys");
  const combinedCompiler = new AutoMovieCompiler({ observe: work.observe });
  try {
    assert.equal(combinedCompiler.replace([declaration]).success, true);
    assert.equal(combinedCompiler.model.product("study-box", { type: "solids" }).success, true);
    assert.equal(combinedCompiler.model.product("study-box", { type: "solids" }).success, true);
    assert.equal(combinedCompiler.model.product("missing-box", { type: "solids" }).success, false);
    assert.equal(combinedCompiler.model.product("missing-box", { type: "solids" }).success, false);
  } finally {
    combinedCompiler.close();
  }
  const combinedResult: IProfileResult = finish(work);
  const combinedProduct: IProfileWorkCount = row(combinedResult, "model.product");
  assert.equal(combinedProduct.unique, 2);
  assert.equal(combinedProduct.hits, 2);
  assert.equal(combinedProduct.calls, 4);
  assert.equal(evaluatedAgain(combinedProduct), 0);
  const combinedBind: IProfileWorkCount = row(combinedResult, "model.bind");
  assert.equal(combinedBind.unique, 2);
  assert.equal(combinedBind.hits, 0);
  assert.equal(combinedBind.calls, 2);
  assert.equal(evaluatedAgain(combinedBind), 0);

  work.start("compiler:verify-evict-service");
  const operation: string = reused[0]!.operation;
  work.observe({ type: "execute", name: operation, entry: "", revision: 1 });
  work.observe({ type: "verify", name: operation, entry: "", revision: 1 });
  work.observe({ type: "reuse", name: operation, entry: "", revision: 1 });
  work.observe({ type: "evict", name: operation, entry: "", revision: 1 });
  work.observe({ type: "service", name: "motion.time.prepare", entry: "", revision: 1 });

  const result: IProfileResult = finish(work);
  const query: IProfileWorkCount = row(result, operation);
  assert.equal(query.unique, 1);
  assert.equal(query.hits, 1);
  assert.equal(query.verifies, 1);
  assert.equal(query.calls, 3);
  assert.equal(query.invalidations, 1);
  assert.equal(evaluatedAgain(query), 0);
  const service: IProfileWorkCount = row(result, "motion.time.prepare");
  assert.equal(service.calls, 1);
  assert.equal(service.bypasses, 1);
  assert.equal(service.unclassified, 1);
  assert.equal(evaluatedAgain(service), 0);

  const summary = summarizeProfiles([{
    id: "compiler:box-reuse",
    motions: ["AutoMovieCompilerMotion.author.program"],
    index: 0,
    total: 1,
    revision: "local",
    status: "measured",
    elapsedMs: 1,
    timing: {
      preparationMs: 0.5, samplingMs: 0.5, packingMs: null, frames: 25,
      durationSeconds: 1, msPerFrame: 0.02, preparationToFilm: 0.0005,
    },
    work: [...observed, ...(result.work ?? [])],
    workCoverage: "compiler-observe",
  }], "local");
  assert.equal(summary.status, 0);
});

test("preparation host action and phase instrumentation attributes compiler work and checkpoints on outer actions", (): void => {
  const checkpoints: IProfileWorkCheckpoint[] = [];
  const work: Work = createProfileWork((event) => checkpoints.push(structuredClone(event)));
  work.start("scene:walk:0");

  const progress = work.listen(() => {});
  const phase = work.listenPhase(() => () => {});

  progress({ type: "action", performer: "actor", act: "walk" });
  work.observe({ type: "execute", name: "motion.phase", entry: "", revision: 0 });
  const endTrial = phase("alignmentTrial", "actor", "walk");
  work.observe({ type: "execute", name: "motion.trial", entry: "", revision: 0 });
  // Findings inside an alignment trial must not hide a later committed finding.
  progress({
    type: "findings",
    errors: [{
      domain: "motion", kind: "reach", severity: "error", path: "trial", axis: "trial",
      performer: "actor", act: "walk", instance: 1, value: 1,
      expected: "reachable", reason: "trial declined", fix: "adjust", feasible: null,
    }],
  });
  endTrial();
  endTrial();
  const endSettlement = phase("settlement", "actor", "walk");
  work.observe({ type: "execute", name: "motion.settle", entry: "", revision: 0 });
  endSettlement();
  progress({ type: "action", performer: "actor", act: "walk", milliseconds: 4.5 });

  assert.equal(checkpoints.length, 1);
  assert.equal(checkpoints[0]!.noticed, undefined);

  const result: IProfileResult = finish(work);
  const placed: IProfileWorkCount = row(result, "motion.phase");
  assert.equal(placed.phase, "placement");
  assert.deepEqual(placed.occurrence, { performer: "actor", act: "walk" });
  assert.equal(row(result, "motion.trial").phase, "trial");
  assert.equal(row(result, "motion.settle").phase, "settlement");
});

test("a phase that no list knows is timed under its own name", (): void => {
  let clock: number = 0;
  const { compilerObserve, completed } = profilePlacements((): void => {}, (): number => clock);
  for (let pass: number = 0; pass < 2; ++pass) {
    let close: (() => void) | undefined;
    compilerObserve({ type: "service", name: "motion.invented", entry: "", revision: 0 }, (done): void => { close = done; });
    clock += 3;
    close!();
  }
  assert.deepEqual(completed.phases, { invented: { count: 2, elapsedMs: 6, exclusiveMs: 6 } });
});

test("an interrupted case retains the first published error, unrounded bounds and unobserved boundaries, and the next case starts empty", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work: Work = createProfileWork((event) => sent.push(structuredClone(event)));
  work.start("trial:shift");
  work.unobserve("gallery:TakeCompute");
  let observed: number = 0;
  const observe = work.listen(() => { ++observed; });
  const firstError: IAutoMovieMotionError = {
    domain: "motion", kind: "reach", severity: "error", path: "wrist", axis: "rotation",
    performer: "actor", act: "pushPull", instance: 1, value: 5.001,
    expected: "at most 5 degrees", reason: "5.0 degrees", fix: "turn the grip",
    feasible: { kind: "range", minimum: 0, maximum: 5, unit: "degrees" },
    location: { filmTime: 0.5 },
  };
  const laterError: IAutoMovieMotionError = {
    domain: "motion", kind: "base", severity: "error", path: "later", axis: "later",
    performer: "actor", act: "shift", instance: 1, value: { hidden: true },
    expected: "supported", reason: "later failure", fix: "place feet", feasible: null,
  };
  observe({ type: "findings", errors: [{ ...firstError, severity: "warning" }] });
  assert.equal(sent.length, 0);
  observe({ type: "findings", errors: [firstError] });
  observe({ type: "findings", errors: [laterError] });
  assert.equal(sent.length, 1);

  const timeout: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), 0, 10, undefined, undefined, sent[0],
  );
  assert.equal(timeout.status, "timeout");
  assert.equal(timeout.firstFinding?.axis, "rotation");
  assert.equal(timeout.firstFinding?.value, 5.001);
  assert.equal(timeout.firstFinding?.maximum, 5);
  assert.equal(timeout.firstFinding?.unit, "degrees");
  assert.equal(timeout.firstFinding?.filmTime, 0.5);
  assert.deepEqual(timeout.unobserved, ["gallery:TakeCompute"]);
  assert.deepEqual(finish(work, "refused").firstFinding, timeout.firstFinding);

  work.start("trial:next");
  observe({ type: "findings", errors: [laterError] });
  assert.equal(observed, 3);
  assert.equal(sent.length, 1);
  const nextResult: IProfileResult = finish(work, "error");
  assert.equal(nextResult.firstFinding, undefined);
  assert.equal(nextResult.unobserved, undefined);
});

test("profileField never invokes getters or proxy traps", (): void => {
  let touches: number = 0;
  function touched(): never {
    ++touches;
    throw new Error("Unexpected read");
  }
  const proxy: object = new Proxy({}, {
    get: touched,
    getOwnPropertyDescriptor: touched,
    getPrototypeOf: touched,
    ownKeys: touched,
  });
  assert.equal(profileField(proxy, "axis"), undefined);
  assert.equal(profileField({ get axis() { return touched(); } }, "axis"), undefined);
  assert.equal(profileField({ axis: "grip" }, "axis"), "grip");
  assert.equal(touches, 0);
});

test("periodic compiler checkpoints preserve partial work on timeout", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work: Work = createProfileWork((event) => sent.push(structuredClone(event)));
  work.start("compiler:many");
  for (let i: number = 0; i < 1025; ++i)
    work.observe({ type: "execute", name: "motion.step", entry: "", revision: 0 });
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.workCheckpoint[0]!.calls, 1024);
  const result: IProfileResult = finish(work);
  assert.equal(row(result, "motion.step").calls, 1025);
});

test("default builds erase the observer and diagnostic builds wire createProfileCompiler end to end", async (): Promise<void> => {
  const plain = { stdin: { contents: "console.log(1)" } };
  const marked = { stdin: { contents: "PROFILE_WORK?.start('observer');console.log(1)" } };
  assert.equal(await bundleProfile(marked), await bundleProfile(plain));
  const diagnostic: string = await bundleProfile(marked, resolve("src/motions/profile/profileWork.ts"));
  assert.ok(diagnostic.includes("PROFILE_WORK"));

  const probeSource: string = await bundleProfile({
    stdin: {
      resolveDir: resolve("src/motions/profile"),
      loader: "ts",
      contents: `
        import { AutoMovieArchetypeBox } from "@automovie/archetypes";
        import { createProfileCompiler } from "./profileCompiler";
        import { AutoMovieCompiler } from "@automovie/compiler";
        declare const PROFILE_WORK: typeof import("./profileWork").PROFILE_WORK | undefined;
        process.send!([{ id: "compiler:probe", motions: ["AutoMovieCompilerMotion.author.program"], fps: 24 }]);
        process.on("message", () => {
          PROFILE_WORK?.start("compiler:probe");
          const compiler = createProfileCompiler();
          const nested = new AutoMovieCompiler();
          try {
            const loc = { file: "probe.ts", line: 1, column: 1 };
            const box = AutoMovieArchetypeBox.create({
              location: loc, id: "b", width: 0.4, height: 0.3, depth: 0.3, mass: 0.5,
            });
            nested.replace([box]);
            nested.model.prepare("b", { tables: ["state"], sites: [] });
            compiler.replace([box]);
            compiler.model.product("b", { type: "solids" });
            compiler.model.product("b", { type: "solids" });
          } finally {
            nested.close();
            compiler.close();
          }
          const result: import("./profileTypes.mjs").IProfileResult = {
            status: "measured",
            elapsedMs: 1,
            timing: {
              preparationMs: 0.5, samplingMs: 0.5, packingMs: null, frames: 13,
              durationSeconds: 0.5, msPerFrame: 0.5 / 13, preparationToFilm: 0.001,
            },
          };
          PROFILE_WORK?.finish(result);
          process.send!(result);
        });
      `,
    },
  }, resolve("src/motions/profile/profileWork.ts"));

  const lines: string[] = [];
  await runProfile(probeSource, { shard: 0, shards: 1, timeoutMs: 30000 }, (line: string): number => lines.push(line));
  assert.equal(lines.length, 1);
  const measured: IProfileRow = JSON.parse(lines[0]!);
  assert.equal(measured.status, "measured");
  assert.equal(measured.workCoverage, "compiler-observe");
  assert.ok((measured.work?.length ?? 0) > 0, "createProfileCompiler forwarded real compiler events");
  assert.ok(measured.work!.some((entry) => entry.hits > 0), "reuse hits observed end to end");
  assert.ok(measured.work!.some((entry) => entry.operation === "model.bind"), "nested SDK session observed");
  const spans = measured.work!.filter((entry) => entry.unique > 0);
  assert.ok(spans.some((entry) => entry.inclusiveMs > 0), "real queries reported completion");
  assert.ok(spans.every((entry) => entry.exclusiveMs >= 0 && entry.exclusiveMs <= entry.inclusiveMs));
  assert.equal(measured.unobserved, undefined);
});

test("real scheduler progress events (C6 request-scoped observer) integrate with profileWork and profilePlacements", (): void => {
  const work: Work = createProfileWork(() => {});
  work.start("compiler:action-progress");
  const placements = profilePlacements(() => {});
  const observe: IAutoMovieCompilerExecution.Observe = (event, onComplete) => {
    if (!onComplete) {
      placements.compilerObserve(event);
      work.observe(event);
      return;
    }
    const closers: (() => void)[] = [];
    const register = (close: () => void): void => {
      closers.push(close);
    };
    placements.compilerObserve(event, register);
    work.observe(event, register);
    if (closers.length > 0)
      onComplete(() => {
        for (let i = closers.length - 1; i >= 0; --i) closers[i]!();
      });
  };
  const compiler = new AutoMovieCompiler({ observe });
  const loc = { file: "website/src/motions/profileWork.test.ts", line: 260, column: 5 };
  try {
    const track = AutoMovieMotionHumanChain.subject("actor").play({
      id: "stand",
      location: loc,
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }),
    });
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "perf",
      location: loc,
      performers: [{
        id: "actor",
        location: loc,
        seed: "stand",
        source: {
          type: "spawn",
          subject: PlaygroundBodies.source("m1", "actor"),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: track.actions,
      }],
    }, { keypoints: ["actor"] });
    assert.equal(prepared.success, true);
  } finally {
    compiler.close();
  }
  assert.equal(placements.completed.count, 1);
  assert.equal(placements.completed.longest?.performer, "actor");
  assert.equal(placements.completed.longest?.act, "stand");
  const result: IProfileResult = finish(work);
  assert.ok((result.work?.length ?? 0) > 0);
  const insidePlacement = result.work!.filter(
    (entry) => entry.phase === "placement" && entry.occurrence?.performer === "actor" && entry.occurrence?.act === "stand",
  );
  assert.ok(insidePlacement.length > 0, "compiler work inside placeAction is attributed to the active action placement");
  for (const entry of result.work!)
    assert.equal(evaluatedAgain(entry), 0, `unexpected repeat on ${entry.operation}`);
});
