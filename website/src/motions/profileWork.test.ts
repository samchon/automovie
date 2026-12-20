import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanLimbGoal, IAutoMovieMotionError, IAutoMoviePose, IAutoMoviePoseVelocity,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "vitest";

import { recordProfileDecision } from "../../build/profileExplanation";
import { bundleProfile, interruptedProfile } from "../../build/profileRun.mjs";
import type { IProfileExplanation, IProfileResult, IProfileWorkCheckpoint, IProfileWorkCount } from "../../build/profileTypes.mjs";
import { createProfileWork } from "../../build/profileWork";

type Work = ReturnType<typeof createProfileWork>;

interface IPlaybackBinding {
  root: number;
  trace: (event: unknown) => void;
}

function finish(observer: Work, status: IProfileResult["status"] = "measured"): IProfileResult {
  const result: IProfileResult = { status, elapsedMs: 0, timing: null };
  observer.finish(result);
  return result;
}

function row(result: IProfileResult, operation: string): IProfileWorkCount {
  const found: IProfileWorkCount | undefined = result.work?.find((entry) => entry.operation === operation);
  assert.ok(found);
  return found;
}

function projector(work: Work, body: object): (...args: unknown[]) => unknown {
  const project: unknown = work.invoke("prepareProjectHumanLimb", () => (): number => 1,
    undefined, [body, "leftArm", "key"]);
  return work.invoke("prepareKeyProjection", () => project, undefined, [project]) as (...args: unknown[]) => unknown;
}

test("equal geometry across projector bindings shares an input, but a changed target or body cannot", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:reach");
  const body: object = {};
  const pose: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
  const initial: IAutoMovieHumanLimbGoal = { point: { x: 0, y: 1, z: 0 }, bend: { x: 1, y: 0, z: 0 } };
  const read = projector(work, body);
  read(pose, initial, []);
  projector(work, body)(pose, { bend: initial.bend, point: initial.point }, []);
  read(pose, { ...initial, point: { x: 1, y: 1, z: 0 } }, []);
  read(pose, { ...initial, point: { x: -0, y: 1, z: 0 } }, []);
  projector(work, {})(pose, initial, []);
  read(pose, initial, [], initial.point);
  const result: IProfileWorkCount = row(finish(work), "lookup");
  assert.equal(result.calls, 6);
  assert.equal(result.unique, 4);
  assert.equal(result.unclassified, 1);
  assert.equal(result.bypasses, 1);
});

test("limb track windows and fitted swivels are separate from cut entry rates", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:track");
  const zero = { x: 0, y: 0, z: 0 };
  const pose: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
  const velocity: IAutoMoviePoseVelocity = { linear: zero, angular: zero, joints: [], spins: [] };
  const entry = { pose, velocity, acceleration: zero, feet: { left: {}, right: {} } };
  const key = {
    type: "stop", time: 0, pose, fitted: { swivel: 0, twist: 0 },
    goal: { point: zero, bend: zero, rotation: { ...zero, w: 1 } },
  };
  const track = { body: {}, limb: "leftArm", start: 0, end: 1, keys: [key], command: "reach" };
  for (const input of [track, { ...track }, { ...track, end: 2 },
    { ...track, keys: [{ ...key, fitted: { swivel: 1, twist: 0 } }] }])
    work.invoke("prepareHumanLimbTrackResult", () => 1, undefined, [input]);
  for (const x of [0, 0, 1]) {
    const changed = { ...entry, velocity: { ...velocity, linear: { ...zero, x } } };
    work.invoke("sameHumanEntryRates", () => x === 0, undefined, [entry, changed]);
  }
  const result: IProfileResult = finish(work);
  assert.equal(row(result, "prepareHumanLimbTrackResult").unique, 3);
  assert.equal(row(result, "sameHumanEntryRates").unique, 2);
});

test("observation never calls a getter or invokes a proxy trap", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:live");
  const read = projector(work, {});
  let touches: number = 0;
  function touched(): never {
    ++touches;
    throw new Error("Unexpected read");
  }
  const live: object = new Proxy({}, {
    get: touched, getOwnPropertyDescriptor: touched, getPrototypeOf: touched, ownKeys: touched,
  });
  assert.equal(read({}, live, []), 1);
  assert.equal(read({}, { get family() { return touched(); } }, []), 1);
  const cycle: { next?: object } = {};
  cycle.next = cycle;
  assert.equal(read(cycle, {}, []), 1);
  assert.equal(touches, 0);
  const lookup = row(finish(work), "lookup");
  assert.equal(lookup.unclassified, 3);
  assert.equal(lookup.unknownEligibility, 2);
  assert.equal(lookup.bypasses, 0);
});

test("oversized input is unclassified without evicting an admitted key", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:budget");
  const read = projector(work, {});
  read({ joints: [] }, {}, []);
  read({ joints: Array.from({ length: 5000 }, (_, index) => index) }, {}, []);
  read({ joints: [] }, {}, []);
  const lookup: IProfileWorkCount = row(finish(work), "lookup");
  assert.equal(lookup.unique, 1);
  assert.equal(lookup.overflow, 1);
  assert.equal(lookup.unclassified, 1);
});

test("a new slot, bypass and rejected settled input have different causes", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:fixed");
  for (const slot of [undefined, {}, { placed: {} }]) {
    work.invoke("prepareFixedHumanPlan", (...args: unknown[]) => (args[3] as () => number)(),
      undefined, [{ settled: true }, slot, {}, () => 1]);
  }
  const fixed: IProfileWorkCount = row(finish(work), "prepareFixedHumanPlan");
  assert.equal(fixed.calls, 3);
  assert.equal(fixed.hits, 0);
  assert.equal(fixed.bypasses, 1);
  assert.equal(fixed.invalidations, 1);
});

test("a caught nested failure leaves exclusive time, actual candidates and rechecks attributable", (): void => {
  let clock: number = 0;
  const work: Work = createProfileWork(() => clock, () => {});
  const failure: Error = new Error("candidate");
  function run(): IProfileResult {
    work.start("scene:repeat:0");
    work.invoke("placement", (): void => {
      clock += 3;
      assert.throws(() => work.invoke("candidate", (): never => {
        clock += 5;
        throw failure;
      }, undefined, []), (error: unknown) => error === failure);
      clock += 2;
      work.invoke("sameHumanEntryRates", () => false, undefined, []);
      work.invoke("sameHumanEntryRates", () => true, undefined, []);
    }, undefined, []);
    return finish(work);
  }
  const result: IProfileResult = run();
  const placement: IProfileWorkCount = row(result, "placement");
  assert.equal(placement.inclusiveMs, 10);
  assert.equal(placement.exclusiveMs, 5);
  const trial: IProfileWorkCount = row(result, "candidate");
  assert.equal(trial.throws, 1);
  assert.equal(trial.candidates, 1);
  assert.equal(trial.consumer, "placement");
  assert.equal(row(result, "sameHumanEntryRates").hits, 1);
  assert.equal(row(result, "sameHumanEntryRates").invalidations, 1);
  assert.equal(row(run(), "candidate").firstPath, trial.firstPath);
});

test("an interrupted case retains the first published error and the next case starts empty", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work: Work = createProfileWork(() => 0, (event) => sent.push(event));
  work.start("trial:shift");
  let observed: number = 0;
  const observe = work.listen(() => { ++observed; });
  const errors: IAutoMovieMotionError[] = [];
  for (const axis of ["first", "later"]) {
    const error: IAutoMovieMotionError = {
      domain: "motion", kind: "base", severity: "error", path: axis, axis,
      performer: "actor", act: "shift", instance: 1, value: { hidden: true },
      expected: "a supported pose", reason: "missing support", fix: "place the feet", feasible: null,
    };
    errors.push(error);
    observe({ type: "findings", errors: [error] });
  }
  assert.equal(sent.length, 1);
  const timeout: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), 0, 10, undefined, undefined, sent[0],
  );
  assert.equal(timeout.status, "timeout");
  assert.equal(timeout.firstFinding?.axis, "first");
  assert.equal(timeout.firstFinding?.reason, "missing support");
  assert.equal(timeout.firstFinding?.value, undefined);
  assert.deepEqual(finish(work, "error").firstFinding, timeout.firstFinding);
  work.start("trial:next");
  observe({ type: "findings", errors });
  assert.equal(observed, 2);
  assert.equal(sent.length, 1);
  assert.equal(finish(work, "error").firstFinding, undefined);
});

test("an error just beyond a physical bound keeps its unrounded measurement", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:grip");
  work.listen(() => {})({
    type: "findings",
    errors: [{
      domain: "motion", kind: "reach", severity: "error", path: "wrist", axis: "rotation",
      performer: "actor", act: "pushPull", instance: 1, value: 5.001,
      expected: "at most 5 degrees", reason: "5.0 degrees", fix: "turn the grip",
      feasible: { kind: "range", minimum: 0, maximum: 5, unit: "degrees" },
      location: { filmTime: 0.5 },
    }],
  });
  const measured = finish(work, "refused").firstFinding!;
  assert.ok(measured.value! > measured.maximum!);
  assert.equal(measured.unit, "degrees");
  assert.equal(measured.filmTime, 0.5);
});

test("a declined timing trial cannot hide a later placement refusal on timeout", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work: Work = createProfileWork(() => 0, (event) => sent.push(structuredClone(event)));
  work.start("scene:contact:0");
  const intent = { subject: "p", capability: "reach", anchor: "first" };
  for (const trial of [true, false]) {
    const place = work.invoke("preparePlaceHumanIntent", () => () => {
      work.invoke("readHumanPerformanceWhere", () => ({ instance: 3 }), undefined, [{}, intent]);
      return { success: false, errors: [{ axis: trial ? "trial" : "placed", severity: "error" }] };
    }, undefined, [{}, intent, [], trial]) as () => void;
    place();
  }
  const last: IProfileWorkCheckpoint = sent.at(-1)!;
  const result: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), 0, 10, undefined, undefined, last,
  );
  assert.equal(sent[0]!.noticed, undefined);
  assert.equal(result.firstFinding?.axis, "placed");
  assert.equal(result.partialWork, true);
  const attempts = result.work!.filter((item) => item.operation === "placement");
  assert.deepEqual(attempts.map((item) => item.phase), ["trial", "placement"]);
  assert.equal(attempts[1]!.occurrence?.instance, 3);
  assert.equal(attempts[1]!.occurrence?.anchor, "first");
  assert.equal(result.work!.find((item) => item.operation === "preparePlaceHumanIntent")?.occurrence?.instance, undefined);
});

test("explanation-only interruptions keep the committed placement error and no trial finding", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work = createProfileWork(() => 0, (event) => sent.push(structuredClone(event)));
  work.start("fixture:explain", "explain");
  const refuse = (axis: string) => () => ({ success: false, errors: [{ severity: "error", axis }] });
  const prior = work.diagnose("prepareAgain", () => refuse("settled"), undefined, []) as () => void;
  const trial = work.diagnose("preparePlaceHumanIntent", () => () => {
    prior();
    return refuse("trial")();
  }, undefined, [{}, {}, [], true]) as () => void;
  trial();
  assert.equal(sent.length, 0);
  const active = work.diagnose("preparePlaceHumanIntent", () => refuse("placed"), undefined, []) as () => void;
  active();
  prior();
  assert.equal(sent.length, 1);
  const result = interruptedProfile(new Error("deadline", { cause: "timeout" }), 0, 7, undefined, undefined, sent[0]);
  assert.equal(result.firstFinding?.axis, "placed");
  assert.equal(result.work, undefined);
});

test("checkpoint delivery time stays out of the complete work stack", (): void => {
  let time: number = 0;
  const work = createProfileWork(() => time, () => { time += 11; });
  work.start("fixture:accounting");
  work.invoke("outer", () => {
    time += 2;
    work.invoke("placement", () => { time += 5; }, undefined, []);
    time += 3;
  }, undefined, []);
  const result = finish(work);
  assert.equal(time, 21);
  assert.equal(row(result, "outer").inclusiveMs, 10);
  assert.equal(row(result, "outer").exclusiveMs + row(result, "placement").exclusiveMs, 10);
});

test("request encoding and explanation recording do not inflate parent or child time", (): void => {
  let time: number = 0;
  let encodingReads: number = 0;
  let recording: boolean = false;
  let traceReads: number = 0;
  const work: Work = createProfileWork((): number => {
    // Charge the trace interval at its closing clock read, before the
    // checkpoint opens a separate interval on this same injected clock.
    if (recording && ++traceReads === 2) time += 11;
    return time;
  }, (): void => {
    assert.equal(time, 30);
    time += 13;
  });
  work.start("fixture:overhead", "both");
  const entry: object = { pose: {}, velocity: {}, acceleration: {}, feet: {} };
  // Request encoding iterates the argument list. Reflect.apply reads it by
  // index. Keep the records themselves plain because the observer skips proxies.
  const entries: object[] = new Proxy<object[]>([entry, entry], {
    get(target: object[], key: string | symbol): unknown {
      if (key !== Symbol.iterator) return Reflect.get(target, key);
      return function* operands(): Generator<object> {
        for (const value of target) {
          ++encodingReads;
          time += 7;
          yield value;
        }
      };
    },
  });
  work.playback((...args: unknown[]): void => {
    const binding: IPlaybackBinding = args[1] as IPlaybackBinding;
    work.invoke("parent", (): void => {
      time += 3;
      work.invoke("sameHumanEntryRates", (): boolean => {
        time += 2;
        recording = true;
        binding.trace({ type: "refused", execution: { root: 0, path: [0], iterations: [] } });
        recording = false;
        time += 3;
        return true;
      }, undefined, entries);
    }, undefined, []);
  }, undefined, [{}]);
  const result: IProfileResult = finish(work);
  assert.equal(encodingReads, 2);
  assert.equal(row(result, "sameHumanEntryRates").unique, 1);
  assert.deepEqual(result.explanation?.events, [
    { type: "refused", root: 0, path: [0], iterations: [] },
  ]);
  assert.equal(time, 46);
  assert.equal(row(result, "sameHumanEntryRates").exclusiveMs, 5);
  assert.equal(row(result, "parent").exclusiveMs, 3);
  assert.equal(row(result, "parent").inclusiveMs, 8);
});

test("a projection hit skips only the geometric call, and settlement can still re-evaluate a template", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:hold");
  let evaluations: number = 0;
  const projection = work.invoke("prepareProjectHumanLimb",
    () => (): number => ++evaluations, undefined, [{}, "leftArm", "key"]) as () => number;
  let saved: number | undefined;
  const lookup = work.invoke("prepareKeyProjection",
    () => (): number => saved ??= projection(), undefined, [projection]) as (...args: unknown[]) => number;
  assert.equal(lookup({}, { target: 1 }, []), 1);
  assert.equal(lookup({}, { target: 1 }, []), 1);
  const settle = work.invoke("prepareAgain",
    () => (retry: boolean): unknown => retry ? work.invoke("readAuthoredHumanMotion", () => 2, undefined, []) : 1,
    undefined, []) as (retry: boolean) => number;
  assert.equal(settle(false), 1);
  assert.equal(settle(true), 2);
  const result: IProfileResult = finish(work);
  assert.equal(row(result, "lookup").calls, 2);
  assert.equal(row(result, "lookup").unique, 1);
  assert.equal(row(result, "lookup").hits, 1);
  assert.equal(row(result, "projection").calls, 1);
  assert.equal(row(result, "settlement").hits, 1);
  assert.equal(row(result, "readAuthoredHumanMotion").calls, 1);
});

test("a nested lead demand and a recovered error cannot become a final refusal", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work = createProfileWork(() => 0, (event) => sent.push(structuredClone(event)));
  work.start("scene:lead:0");
  const origin = { subject: "a", capability: "hold" };
  const demand = { subject: "b", capability: "turn" };
  const prepared = work.invoke("preparePlaceHumanIntent", () => () =>
    ({ success: false, errors: [{ severity: "error", axis: "prepared" }] }),
  undefined, [{}, demand, [], false]) as () => void;
  const lead = work.invoke("preparePlaceHumanIntent", () => () => {
    prepared();
    const child = work.invoke("preparePlaceHumanIntent", () => () =>
      ({ success: false, errors: [{ severity: "error", axis: "child" }] }),
    undefined, [{}, demand, [], false]) as () => void;
    child();
  }, undefined, [{}, origin, [], true]) as () => void;
  lead();
  assert.ok(sent.length > 0 && sent.every((item) => item.noticed === undefined));
  const attempt = work.invoke("preparePlaceHumanIntent", () => () =>
    ({ success: false, errors: [{ severity: "error", axis: "recovered" }] }),
  undefined, [{}, origin, [], false]) as () => void;
  attempt();
  assert.equal(sent.at(-1)?.noticed?.axis, "recovered");
  const result = finish(work);
  assert.equal(result.firstFinding, undefined);
  assert.deepEqual(result.work?.filter((item) => item.operation === "placement")
    .map((item) => item.phase), ["trial", "trial", "trial", "placement"]);
});

test("retry ordinals restart at each pace pass and fixed hits do not evaluate the solve", (): void => {
  const work = createProfileWork(() => 0, () => {});
  work.start("trial:pace");
  const pace = work.invoke("preparePaceHumanMotion", () => () => {
    for (let i = 0; i < 2; ++i)
      work.invoke("readAuthoredHumanMotion", () => null, undefined, []);
  }, undefined, []) as () => void;
  pace();
  pace();
  const cached = {};
  assert.equal(work.invoke("prepareFixedHumanPlan", () => cached, undefined,
    [{ settled: true }, { placed: {} }, {}, () => assert.fail("cached plan")]), cached);
  const result = finish(work);
  assert.deepEqual(result.work?.filter((item) => item.operation === "readAuthoredHumanMotion")
    .map((item) => [item.pass, item.attempt]), [[1, 1], [1, 2], [2, 1], [2, 2]]);
  assert.equal(row(result, "prepareFixedHumanPlan").hits, 1);
});

test("a retained reader cannot charge another case and candidate checkpoints preserve partial work", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work = createProfileWork(() => 0, (event) => sent.push(structuredClone(event)));
  work.start("trial:first");
  const stale = projector(work, {});
  finish(work);
  work.start("trial:next");
  assert.equal(stale({}, {}, []), 1);
  for (let i = 0; i < 1025; ++i)
    work.invoke("candidate", () => 0, undefined, []);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0]!.workCheckpoint.map((item) => [item.operation, item.calls]), [["candidate", 1024]]);
  const result = finish(work);
  assert.equal(result.work?.length, 1);
  assert.equal(row(result, "candidate").calls, 1025);
});

test("opaque prefixes release their interned records and the case cap stays explicit", (): void => {
  const work = createProfileWork(() => 0, () => {});
  work.start("trial:records");
  const lookup = projector(work, {});
  function batch(index: number): object[] {
    return Array.from({ length: 1000 }, (_, i) => ({ x: index * 1000 + i }));
  }
  for (let i = 0; i < 67; ++i)
    lookup({ joints: batch(i), read: () => 1 }, {}, []);
  for (let i = 67; i < 134; ++i) lookup({ joints: batch(i) }, {}, []);
  lookup({ joints: batch(67) }, {}, []);
  const result = row(finish(work), "lookup");
  assert.equal(result.unique, 65);
  assert.equal(result.overflow, 2);
  assert.equal(result.unclassified, 69);
});

test("the workspace and depth limit cannot alias an ordinary projection", (): void => {
  const work = createProfileWork(() => 0, () => {});
  work.start("trial:workspace");
  const lookup = projector(work, {});
  let nested: object = {};
  for (let i = 0; i < 40; ++i) nested = { nested };
  lookup({}, {}, []);
  lookup({}, {}, [], undefined, undefined, {});
  lookup(nested, {}, []);
  const result = row(finish(work), "lookup");
  assert.equal(result.unique, 1);
  assert.equal(result.unclassified, 2);
  assert.equal(result.bypasses, 0);
  assert.equal(result.overflow, 1);
});

test("default builds erase the observer and diagnostic builds inject compiler work without private paths", async (): Promise<void> => {
  const plain = { stdin: { contents: "console.log(1)" } };
  const marked = { stdin: { contents: "PROFILE_WORK?.start('observer');console.log(1)" } };
  assert.equal(await bundleProfile(marked), await bundleProfile(plain));
  const diagnostic: string = await bundleProfile(marked, resolve("build/profileWork.ts"));
  assert.ok(diagnostic.includes("PROFILE_WORK"));
});

test("compiler execution observer counts deterministic execution, reuse savings, and preserves counts across refusals", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("compiler:box-reuse");
  const compiler = new AutoMovieCompiler({ observe: work.observe });
  try {
    const location = { file: "website/src/motions/profileWork.test.ts", line: 468, column: 5 };
    const declaration = AutoMovieArchetypeBox.create({
      location,
      id: "study-box",
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      mass: 0.65,
    });
    assert.equal(compiler.replace([declaration]).success, true);
    const first = compiler.model.product("study-box", { type: "solids" });
    assert.equal(first.success, true);
    const second = compiler.model.product("study-box", { type: "solids" });
    assert.equal(second.success, true);
    const missing = compiler.model.product("missing-box", { type: "solids" });
    assert.equal(missing.success, false);
  } finally {
    compiler.close();
  }
  const result: IProfileResult = finish(work);
  const observed: IProfileWorkCount[] = (result.work ?? []).filter((entry) => entry.consumer === "compiler");
  assert.ok(observed.length > 0, "compiler observer recorded work rows");
  const reused: IProfileWorkCount[] = observed.filter((entry) => entry.hits > 0);
  assert.ok(reused.length > 0, "repeated model product read recorded deterministic reuse hits");
  for (const entry of reused) {
    assert.equal(entry.unique, 1, `operation ${entry.operation} executed once before reuse`);
    assert.ok(entry.calls >= entry.unique + entry.hits);
  }
});

test("bound frame and pair readers are counted at each level, and a declined reader stays absent", (): void => {
  const work: Work = createProfileWork(() => 0, () => {});
  work.start("fixture:arm");
  const pair = (): number[] => [];
  const frame = work.invoke("prepareCrossing", () => (): typeof pair => pair, undefined, []) as (k: number) => typeof pair;
  const read = frame(0);
  read();
  read();
  frame(1)();
  assert.equal(work.invoke("prepareHumanArmTrajectoryMaterialSweep", () => undefined, undefined, []), undefined);
  const evaluate = work.invoke("prepareHumanArmTrajectoryEvaluate", () => (): string => "evaluated", undefined, []) as () => string;
  assert.equal(evaluate(), "evaluated");
  const result: IProfileResult = finish(work);
  assert.deepEqual(
    ["prepareCrossing", "crossingFrame", "crossing", "prepareHumanArmTrajectoryMaterialSweep", "evaluate"]
      .map((operation: string): number => row(result, operation).calls),
    [1, 2, 3, 1, 1],
  );
  assert.equal(result.work?.some(({ operation }) => operation === "materialSweep"), false);
});

test("explanations retain refusal order without work counters or live values", (): void => {
  const sent: IProfileWorkCheckpoint[] = [];
  const work = createProfileWork(() => 0, (event) => sent.push(structuredClone(event)));
  work.start("scene:refusal:0", "explain");
  const subject = {};
  const seen: object = {};
  const result = work.playback(function (this: unknown, ...args: unknown[]) {
    assert.equal(this, seen);
    assert.equal(args[0], subject);
    const binding: IPlaybackBinding = args[1] as IPlaybackBinding;
    const execution = {
      root: binding.root, stage: "placement", pass: 1, attempt: 0, path: [2], iterations: [],
    };
    binding.trace({
      type: "refused", slot: 2, execution, ordinal: 1, cause: 0, axis: "skipUnplaced",
      get payload() { return assert.fail("a live payload must not be read"); },
    });
    return subject;
  }, seen, [subject]);
  assert.equal(result, subject);
  const interrupted = interruptedProfile(new Error("timeout", { cause: "timeout" }), 1, 3,
    undefined, undefined, sent[0]);
  assert.equal(interrupted.work, undefined);
  assert.equal(interrupted.partialWork, true);
  assert.deepEqual(interrupted.explanation?.events, [{
    type: "refused", slot: 2, ordinal: 1, cause: 0, axis: "skipUnplaced",
    root: 0, stage: "placement", pass: 1, attempt: 0, path: [2], iterations: [],
  }]);
  const finished = finish(work, "refused");
  assert.deepEqual(finished.explanation, interrupted.explanation);
  assert.equal(finished.work, undefined);
  work.start("trial:already-bound", "both");
  const existing = {};
  work.playback((...args) => assert.equal(args[1], existing), undefined, [subject, existing]);
  const combined = finish(work);
  assert.deepEqual(combined.work, []);
  assert.deepEqual(combined.explanation, { roots: 0, events: [], omitted: 0, occupied: 1 });
});

test("explain mode emits the settlement cause without reading payloads", (): void => {
  const work = createProfileWork(() => 0, () => {});
  work.start("scene:fixture:0", "explain");
  work.playback((...args: unknown[]) => {
    const binding: IPlaybackBinding = args[1] as IPlaybackBinding;
    binding.trace({
      type: "retained", slot: 2, reason: "demand", settlementCause: "propRecheck",
      execution: { root: binding.root, stage: "settlement", path: [2], placementAttempt: 1, attempt: 0 },
      get payload() { return assert.fail("a live payload must not be read"); },
    });
  }, undefined, [{}]);
  assert.deepEqual(finish(work).explanation?.events, [{
    type: "retained", slot: 2, reason: "demand", settlementCause: "propRecheck",
    root: 0, stage: "settlement", path: [2], placementAttempt: 1, attempt: 0,
  }]);
});

test("a witness path is never silently shortened or obtained through a proxy", (): void => {
  const report: IProfileExplanation = { roots: 1, events: [], omitted: 0, occupied: 0 };
  const proxy = new Proxy([], { getOwnPropertyDescriptor: () => assert.fail("proxy trap") });
  for (const path of [proxy, Array(65).fill(0), [2, 3]])
    recordProfileDecision(report, { type: "eliminated", source: { root: 0, path } });
  assert.equal(report.omitted, 2);
  assert.deepEqual(report.events, [{ type: "eliminated", root: 0, path: [2, 3] }]);
});

test("an overflow and a late playback cannot replace retained schedule evidence", (): void => {
  const work = createProfileWork(() => 0, () => {});
  work.start("fixture:first", "explain");
  let trace: (event: unknown) => void = () => assert.fail("missing playback binding");
  work.playback((...args) => {
    trace = (args[1] as IPlaybackBinding).trace;
  }, undefined, [{}]);
  const execution = { root: 0, path: [0], iterations: [] };
  for (let ordinal = 0; ordinal <= 4096; ++ordinal)
    trace({ type: "published", execution, ordinal, severity: "warning" });
  const report = finish(work).explanation!;
  assert.equal(report.events.length, 4096);
  assert.equal(report.events[0]?.ordinal, 0);
  assert.equal(report.events.at(-1)?.ordinal, 4095);
  work.start("fixture:later", "explain");
  trace({ type: "refused", execution, ordinal: 4097 });
  assert.equal(report.omitted, 1);
  assert.deepEqual(finish(work).explanation?.events, []);
});
