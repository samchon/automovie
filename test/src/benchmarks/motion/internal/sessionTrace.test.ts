import * as archetypes from "@automovie/archetypes";
import * as compiler from "@automovie/compiler";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieRigLink, IAutoMovieStaging } from "@automovie/interface";
import * as kinematics from "@automovie/kinematics";
import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { inflateRawSync } from "node:zlib";
import { test, vi } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";
import { compareRows } from "./compareRows.ts";
import { compareSessions } from "./compareSessions.ts";
import { countWork } from "./countWork.ts";
import { createCast } from "./createCast.ts";
import { describeWitness } from "./describeWitness.ts";
import { digest } from "./digest.ts";
import { editSession } from "./editSession.ts";
import { keepSessionReaders } from "./keepSessionReaders.ts";
import { markWorkload } from "./markWorkload.ts";
import { readSession } from "./readSession.ts";
import { sampleSession } from "./sampleSession.ts";
import { sdkBody } from "./sdkBody.ts";
import { sdkCruise } from "./sdkCruise.ts";
import { sdkDrive } from "./sdkDrive.ts";
import { sdkFrames } from "./sdkFrames.ts";
import { sdkStage } from "./sdkStage.ts";
import { sdkTrot } from "./sdkTrot.ts";
import { sdkWalk } from "./sdkWalk.ts";
import { sessionParity } from "./sessionParity.ts";
import { sessionRequests } from "./sessionRequests.ts";
import { sessionSeeks } from "./sessionSeeks.ts";
import { sessionTrace } from "./sessionTrace.ts";
import { sessions } from "./sessions.ts";
import { stringifyObservation } from "./stringifyObservation.ts";

const trial = (
  scene: string,
  answer: unknown,
  capture = sessionTrace(),
): IMotionRow => ({
  workload: "sessions",
  input: { scene },
  case: "cold",
  inputHash: "same",
  outcome: "measured",
  outputHash: digest(answer),
  timing: { wallMs: 1, cpuMs: 1 },
  trace: capture.finish(answer, digest(answer), {}),
});

test("the console description leaves the answer, scores and full recorded observations available for judgement", () => {
  const trace = sessionTrace();
  const sample = {
    second: 0.5,
    side: "left",
    value: new Float64Array([0, -0, Infinity]),
  };
  const probe = channel(SESSION_CHANNEL);
  trace.during(() => probe.publish({ kind: "reader", value: sample }));
  sample.value[0] = 9;
  assert.throws(
    () =>
      trace.during(() => {
        throw new Error("interrupted");
      }),
    /interrupted/u,
  );
  probe.publish({ kind: "outside", value: sample });
  const answer = { digest: "a", curves: [{ times: [0, 1] }] };
  const before = trial("limb", answer, trace);
  const original = JSON.stringify(before);
  const shown = describeWitness({ ...before, closed: before.trace });
  assert.ok(!JSON.stringify(shown).includes('"witness"'));
  assert.equal(JSON.stringify(before), original);
  const bytes = Buffer.from(
    (before.trace as { witness: string }).witness,
    "base64",
  );
  assert.equal((shown.trace as { signature: string }).signature, digest(bytes));
  const saved = JSON.parse(inflateRawSync(bytes).toString("utf8"));
  assert.deepEqual(saved.order, ["reader"]);
  assert.deepEqual(JSON.parse(saved.events.reader[0]).value.data, {
    0: 0,
    1: { $number: "-0" },
    2: { $number: "Infinity" },
  });
  assert.equal(digest(saved.answer), before.outputHash);
  assert.throws(() => trace.finish(answer, "invalid", {}));
  assert.throws(() => trace.finish(answer, digest(answer), { solvePose: 1 }));
  const after = trial("limb", { digest: "b", curves: [{ times: [0, 2] }] });
  const verdict = compareRows(sessions, [before], [after], () => assert.fail());
  assert.equal(verdict.status, "fault");
  assert.ok(verdict.faults.includes("outputHash differs"));
  assert.ok(verdict.faults.includes("answer.curves[0].times[1] [1,2]"));
  const partial = { ...before, trace: { scores: [1] }, closed: before.trace };
  const partialView = describeWitness(partial);
  assert.equal(partialView.trace, partial.trace);
  assert.deepEqual(compareSessions(partial, before), [
    "trace.witness present [false,true]",
    "closed.witness present [true,false]",
  ]);
  assert.deepEqual(compareSessions(before, partial), [
    "trace.witness present [true,false]",
    "closed.witness present [false,true]",
  ]);
  const missing = compareSessions({ ...before, closed: before.trace }, after);
  assert.equal(missing[0], "closed.witness present [true,false]");
  assert.ok(missing.includes("answer.curves[0].times[1] [1,2]"));
});

test("a reader difference alone still identifies the first side and value after an edit or a missing end", () => {
  for (const kind of ["reader", "retained"]) {
    const read = (z: number) => {
      const trace = sessionTrace();
      for (const side of ["left", "right"])
        trace.record(kind, { second: 1, side, value: { z: side === "right" ? z : 0 } });
      return { ...trial("limb", { motion: "same" }, trace), [kind === "reader" ? "readerHash" : "retainedReaderHash"]: digest({ z }) };
    };
    const details = compareSessions(read(-0), read(0)).join("\n");
    assert.ok(details.includes(kind + "[1].value.z"));
    assert.ok(details.includes('"side":"right"'));
    assert.ok(details.includes("-0"));
    assert.deepEqual(compareSessions(read(0), read(0)), []);
  }
});

test("equal reuse counts still expose the first different pose request and its preceding execution", () => {
  const request = (second: number, failed = false) => {
    const trace = sessionTrace();
    const props = {
      second: 0,
      side: "left",
      part: { unknowns: [{ body: 2, coordinates: [1, 5] }] },
    };
    const version = "first";
    trace.record("pose-work", { unit: "leg", type: "execute", props, version });
    trace.record("pose-executed", { unit: "leg", answer: { x: 2 }, version });
    trace.record("pose-executed", { unit: "other", answer: { x: 0 }, version });
    trace.record("target", { second, side: "right" });
    if (failed) trace.record("target-failed", { second, side: "right" });
    trace.record("pose-work", {
      unit: "leg",
      type: "reuse",
      props: { ...props, second },
      version,
    });
    assert.throws(() =>
      trace.finish({}, digest({}), {}, { "stagingCompilation.pose.reuse": 2 }),
    );
    return trial("hold", { second }, trace);
  };
  const output = compareSessions(request(1), request(2)).join("\n");
  assert.ok(output.includes("pose-reuse[0].second [1,2]"));
  assert.ok(output.includes("target[0].second [1,2]"));
  assert.ok(output.includes('"previous":0'));
  const reused = compareSessions(request(1), request(2)).find((one) => one.includes("pose-reuse[0]"))!;
  const origins = JSON.parse(reused).origin;
  assert.deepEqual(
    origins.map(({ previous }: { previous: number }) => previous),
    [0, 0],
  );
  assert.equal(origins[0].target.second, 1);
  assert.equal(origins[1].target.second, 2);
  assert.equal(origins[0].target.side, "right");
  const failed = compareSessions(request(1, true), request(2, true)).find((one) => one.includes("pose-reuse[0]"))!;
  const after = JSON.parse(failed).origin;
  assert.equal(after[0].target, null);
  assert.equal(after[1].target, null);
  assert.ok(output.includes('"coordinates":[1,5]'));
});

test("the six new rate answers stay failures of equality, with an independent difference beside them", () => {
  for (const scene of ["slides-report", "slides-held"]) {
    const row = (rates: boolean, extra: number) => {
      const answers = [0, 1, 2].flatMap((at) =>
        ["lower", "upper"].flatMap((part) => [
          { part, at },
          ...(rates ? [{ part: part + ".rate", at }] : []),
        ]),
      );
      const report = { value: { statements: [0, 1, 2, 3, { answers }], extra } };
      return trial(scene, scene === "slides-held" ? { result: report } : report);
    };
    const left = row(false, 1);
    const right = row(true, 1);
    const verdict = compareRows(sessions, [left], [right], () => assert.fail());
    assert.equal(verdict.status, "fault");
    const facts = JSON.parse(
      verdict.faults.find((text) => text.startsWith('{"rates":'))!,
    );
    assert.equal(facts.rates[1].length, 6);
    assert.equal(facts.other, null);
    assert.ok(
      compareSessions(left, row(true, 3)).join("").includes("extra [1,3]"),
    );
  }
});

test("timing omits the session instrumentation and a counted bundle rejects missing or repeated sites", async () => {
  assert.equal(await markWorkload("sessions", undefined, false), undefined);
  const counted = await markWorkload("sessions", [], false);
  assert.ok(counted);
  const file = "packages/compiler/src/internal/records/register.ts";
  const source = "const { record, answer, borrowed } = find(request, frame, query, asked);";
  const legacy = "const { record, answer } = find(request, frame, query, asked);";
  for (const invalid of ["", source + source, legacy + legacy, legacy + source,
    source.replace("answer, borrowed", "borrowed"), source.replace("asked", "other")])
    assert.throws(() => counted.instrument(file, invalid), /Unexpected site/u);
  const previous = await markWorkload("sessions", [], false);
  assert.ok(previous);
  const old = previous.instrument(file, legacy);
  assert.equal(old.split(legacy).length, 2);
  assert.doesNotMatch(old, /borrowed/u);
  assert.match(old, /pose-input[\s\S]+find\(request[\s\S]+pose-answer.*serial: record\.serial/u);
  const marked = counted.instrument(file, source);
  assert.throws(() => counted.instrument(file, source), /Repeated session source/u);
  assert.equal(marked.split(source).length, 2);
  for (const text of [old, marked]) {
    assert.equal(text.split('name: "pose.lookup"').length, 2);
    assert.equal(text.split('kind: "pose-input"').length, 2);
    assert.equal(text.split('kind: "pose-answer"').length, 2);
  }
  assert.match(marked, /pose-answer.*answer, version: asked\.version, serial: record\.serial, borrowed/u);
  assert.ok(
    marked.indexOf("pose-input") < marked.indexOf(source) && marked.indexOf(source) < marked.indexOf("pose-answer"),
  );
  assert.equal(counted.instrument("unrelated", source), source);
  assert.throws(() => counted.finish(), /Missing session/u);
});

test("a call and its retained reader use each recorded side once and keep their original digest", () => {
  const trace = sessionTrace();
  const calls: string[] = [];
  const read = (
    { side, second, rates }: { side: string; second: number; rates: true },
  ) => {
    assert.equal(rates, true);
    calls.push(second + "/" + side);
    return side === "left" ? -second : second;
  };
  const expected = digest([-5, 5, -1, 1, -3, 3]);
  assert.equal(sampleSession(1, 5, read, trace), expected);
  assert.equal(sampleSession(1, 5, read, trace, "retained"), expected);
  assert.equal(sampleSession(1, 5, read), expected);
  const order = ["5/left", "5/right", "1/left", "1/right", "3/left", "3/right"];
  assert.deepEqual(calls, [...order, ...order, ...order]);
  assert.deepEqual(trace.finish({}, digest({}), {}).counts, {
    reader: 6,
    retained: 6,
  });
});

test("support comparison keeps the earlier check and separates changed centre, force and moment coefficients", () => {
  const run = (z: number) => {
    const trace = sessionTrace();
    const curve = (value: number) => ({
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, value),
    });
    for (const value of [0, z]) {
      trace.record("check-in", {
        pieces: [{ place: curve(value) }],
        masses: [
          {
            centre: curve(value),
            load: { force: curve(420 * value), moment: curve(0) },
          },
        ],
      });
      trace.record("check-out", { score: [{ rank: 100, misses: [value] }] });
      trace.record("opening", {
        isMoved: value === 1,
        isAsked: false,
        isLedAnew: false,
      });
    }
    const answer = { z };
    return {
      ...trial("squat", answer),
      trace: trace.finish(answer, digest(answer), { checkBase: 2 }),
    };
  };
  const differences = compareSessions(run(1), run(2));
  assert.ok(
    differences.some((one) =>
      one.includes("check-in[1].masses[0].centre.coefficients.data.1 [1,2]"),
    ),
  );
  assert.ok(
    differences.some((one) => one.includes("opening[1].isMoved [true,false]")),
  );
  assert.ok(
    differences.some(
      (one) => one.includes('"curve":"force"') && one.includes('"peak":420'),
    ),
  );
  assert.ok(
    differences.some(
      (one) => one.includes('"curve":"moment"') && !one.includes('"peak"'),
    ),
  );
});

test("session accounting distinguishes signed zero before trusting matching hashes", () => {
  const left = trial("limb", { value: { x: -0 } });
  const right = { ...trial("limb", { value: { x: 0 } }), outputHash: left.outputHash };
  assert.match(compareSessions(left, right)[0]!, /answer\.value\.x .*"-0".*,0/u);
});

test("session accounting reports the first reordered warning without losing repeats", () => {
  const left = trial("limb", { warnings: ["a", "a", "b"] });
  const right = trial("limb", { warnings: ["a", "b", "a"] });
  assert.match(compareSessions(left, right)[0]!, /answer\.warnings\[1\] \["a","b"\]/u);
});

test("session accounting separates a missing result from explicit undefined in either order", () => {
  const left = trial("limb", { success: false, value: undefined });
  const right = trial("limb", { success: false });
  for (const [base, head] of [[left, right], [right, left]] as const)
    assert.match(compareSessions(base, head)[0]!, /answer fields .*value.*\$undefined/u);
});

test("session accounting cannot mistake public keys or sparse holes for markers", () => {
  for (const [value, impostor] of [
    [-0, { $number: "-0" }], [undefined, { $undefined: true }], [2n, { $bigint: "2" }],
    [new Array(1), [undefined]], [new Array(1), [{ $hole: true }]],
    [new Map([[1, 2]]), { $map: [[1, 2]] }], [new Set([1, 2]), new Set([2, 1])],
    [new Map([[1, 2], [3, 4]]), new Map([[3, 4], [1, 2]])],
  ]) {
    assert.notEqual(stringifyObservation(value), stringifyObservation(impostor));
    assert(compareSessions(trial("limb", { value }), trial("limb", { value: impostor })).length);
  }
  const item = { answer: 1 };
  assert.notEqual(stringifyObservation([item, item]), stringifyObservation([item, { ...item }]));
  assert.throws(() => stringifyObservation({ read: () => 1 }), /Project readers/u);
  assert.throws(() => stringifyObservation({ [Symbol()]: 1 }), /symbol/u);
  assert.throws(() => stringifyObservation(Object.assign(new Map(), { extra: 1 })), /collection/u);
  assert.throws(() => stringifyObservation(Object.defineProperty({}, "extra", { value: 1 })), /non-enumerable/u);
  assert.throws(() => stringifyObservation(Object.defineProperty([], "0", { value: 1 })), /non-enumerable/u);
  const circle: unknown[] = [];
  circle.push(circle);
  assert.notEqual(stringifyObservation(circle), stringifyObservation([{ $ref: 0 }]));
  assert.notEqual(stringifyObservation({ $ref: 0 }), stringifyObservation({ $$ref: 0 }));
  assert.notEqual(stringifyObservation([undefined]), stringifyObservation([{ $undefined: true }]));
});

test("sampled reads skip the clock when no stage asks for elapsed values", () => {
  for (const size of [8, 16]) {
    const extra = Array.from({ length: size - 3 }, (_, i) => i + 1);
    const samples: [boolean, number][] = [];
    const read = ({ second, side }: { second: number; side: string }) => [second, side];
    let ticks = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => ++ticks);
    try {
      const plain = sampleSession(0, size, read, undefined, "reader", extra);
      assert.equal(ticks, 0);
      const observed = sampleSession(0, size, read, undefined, "reader", extra,
        (first, elapsed) => samples.push([first, elapsed]));
      assert.equal(observed, plain);
      assert.equal(ticks, 4 * size);
      assert.deepEqual(samples, Array.from({ length: 2 * size }, (_, i) => [i === 0, 1]));
    } finally {
      clock.mockRestore();
    }
  }
});

test("Move product guarantees to their readers and bound failure diagnostics", () => {
  function compare(left: IMotionRow, right: IMotionRow) {
    const witnesses = new Set([left, right].map((row) => (row.trace as { witness: string }).witness));
    const from = vi.spyOn(Buffer, "from");
    try {
      const messages = compareSessions(left, right);
      // The enclosing witnesses still have to be opened. Account separately
      // for any decoded backing bytes used to locate the mismatch.
      let decoded = 0;
      for (const args of from.mock.calls as readonly unknown[][]) {
        const [value, encoding] = args;
        if (encoding === "base64" && typeof value === "string" && !witnesses.has(value))
          decoded += Buffer.byteLength(value, "base64");
      }
      return { messages, decoded };
    } finally {
      from.mockRestore();
    }
  }
  for (const size of [8192, 16384]) {
    const bytes = new Uint8Array(size);
    bytes.fill(127);
    const row = () => trial("limb", { value: bytes.buffer });
    const before = row();
    const equal = compare(before, row());
    assert.deepEqual(equal.messages, []);
    assert.equal(equal.decoded, 0);
    const identity = digest(Buffer.from(bytes).toString("base64"));
    for (const at of [0, 1, 2, size - 1]) {
      bytes[at] = 1;
      const { messages, decoded } = compare(before, row());
      bytes[at] = 127;
      assert.ok(decoded <= 12, String(decoded));
      assert.ok(messages[0]?.includes(`answer.value.bytes[${at}] [127,1]`));
      assert.ok(messages[0]?.includes(`lengths [${size},${size}]`));
      assert.ok(messages[0]?.includes(identity));
      assert.ok(Buffer.byteLength(messages.join("")) < 1024);
    }
    const shorter = trial("limb", { value: bytes.slice(0, size - 1).buffer });
    const missing = trial("limb", {});
    for (const [base, head] of [[before, shorter], [shorter, before]] as const) {
      const { messages, decoded } = compare(base, head);
      assert.ok(decoded <= 12);
      assert.ok(messages[0]?.includes(`bytes[${size - 1}]`));
      assert.ok(messages[0]?.includes("$missing"));
    }
    const view = trial("limb", { value: bytes });
    for (const [base, head] of [
      [before, missing], [missing, before], [view, missing], [missing, view],
    ] as const) {
      const { messages, decoded } = compare(base, head);
      assert.equal(decoded, 0);
      assert.ok(messages[0]?.includes(identity));
      assert.ok(Buffer.byteLength(messages.join("")) < 1024);
    }
  }
});

test("session accounting compares the view offset and every backing byte", () => {
  const sample = (bytes: number[], offset = 1) =>
    trial("limb", { view: new DataView(Uint8Array.from(bytes).buffer, offset, 1) });
  const left = sample([0, 4, 4]);
  assert.match(compareSessions(left, sample([0, 4, 4], 2))[0]!, /byteOffset/u);
  assert.match(compareSessions(left, sample([0, 5, 4]))[0]!, /buffer\.bytes\[1\] \[4,5\]/u);
  assert.match(compareSessions(left, sample([9, 4, 4]))[0]!, /buffer\.bytes\[0\] \[0,9\]/u);
});

test("session accounting checks a closed-only difference at its original body and coordinate", () => {
  const one = (z: number, x = 0) => {
    const trace = sessionTrace();
    const closed = sessionTrace();
    trace.record("reader", { second: 1, side: "left", value: x });
    closed.record("closed", { second: 2, side: "right",
      value: { bodies: [{ values: Float64Array.of(1, z) }] } });
    return { ...trial("limb", {}, trace), closed: closed.finish({}, digest({}), {}) };
  };
  const first = compareSessions(one(-0), one(0))[0]!;
  for (const field of ['"scene":"limb"', '"request":"cold"', '"phase":"closed"', '"second":2',
    '"side":"right"', '"body":0', '"coordinate":1', '"-0"'])
    assert(first.includes(field), field);
  assert.match(compareSessions(one(-0), one(0, 1))[0]!, /"phase":"reader"/u);
});

test("session accounting captures a reused view before the next call and checks each retained history", () => {
  const capture = (kind: string, bad: boolean) => {
    const trace = sessionTrace();
    const buffer = new Float64Array(1);
    sampleSession(0, 2, ({ second, side }) => {
      buffer[0] = bad && second === 2 && side === "left" ? 3 : second;
      return buffer;
    }, trace, kind);
    buffer[0] = 100;
    return trial("limb", {}, trace);
  };
  const original = capture("reader", false);
  assert.match(compareSessions(original, capture("reader", true), "reader")[0]!, /value\.data\.0 \[2,3\]/u);
  for (const kind of ["retained", "closed"] as const) {
    assert.deepEqual(compareSessions(original, capture(kind, false), kind), []);
    assert.match(compareSessions(original, capture(kind, true), kind)[0]!, /value\.data\.0 \[2,3\]/u);
  }
});

test("session accounting compares inputs and forced results while permitting internal work to change", () => {
  const one = (source: string, probes: number, ready: boolean) => {
    const trace = sessionTrace();
    trace.record("input", { source });
    for (let i = 0; i < probes; ++i) trace.record("target", { second: i });
    trace.record("prepared", { ready });
    return trial("limb", { pose: [1] }, trace);
  };
  const clean = one("a", 0, true);
  assert.deepEqual(compareSessions(clean, one("a", 2, true)), []);
  assert.match(compareSessions(clean, one("b", 0, false))[0]!, /input\[0\]\.source/u);
  assert.match(compareSessions(clean, one("a", 2, false), "fresh")[0]!, /prepared\[0\]\.ready/u);
});

test("session accounting reads both sides of repeated knots in forward, backward and mixed order", () => {
  const seeks = sessionSeeks({
    type: "staged-motion", staging: "motion", digest: "", interval: { start: 0, end: 4 },
    curves: [{ kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
      coefficients: new Float64Array(8), repeats: { count: 2, rise: Float64Array.of(1) } }],
    bodies: [], orders: [], events: [], relations: [],
    instants: [{ statement: { path: ["cut"], passes: [] }, second: 1.5 }],
  }, (times, knot, pass) => times[knot]! + 2 * pass);
  const visits: string[] = [];
  sampleSession(0, 4, ({ second, side }) => visits.push(second + "/" + side), undefined, "reader", seeks);
  assert.deepEqual(visits.slice(6), [0, 1, 1.5, 2, 3, 4, 4, 3, 2, 1.5, 1, 0, 4, 0, 3, 1, 2, 1.5]
    .flatMap(second => [second + "/left", second + "/right"]));
});

test("session accounting follows the selected equal pose source and ignores the discarded one", () => {
  const stage: IAutoMovieStaging = {
    type: "staging", id: "choices", bodies: [], clearance: null, gravity: { x: 0, y: -1, z: 0 },
    tolerance: { distance: 0.001, time: 0.001, angle: 1 },
    statements: [{ type: "group", id: "walk", statements: [
      { type: "instant", id: "high3", at: { type: "second", second: 1.7 } },
      { type: "goal", id: "swing3", when: { type: "moment", at: { type: "instant", id: "high3" } },
        aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body: "mover" } } },
    ] }],
  };
  const follow = (choice: "first" | "other" | "detached" | "moved") => {
    const group = editSession(stage, "limb", choice, sdkTrot).statements[0]!;
    assert(group.type === "group");
    const goal = group.statements.find(one => one.type === "goal");
    assert(goal?.type === "goal" && goal.when.type === "moment" && goal.when.at.type === "instant");
    const id = goal.when.at.id;
    const selected = group.statements.find(one => one.id === id);
    assert(selected?.type === "instant" && selected.at?.type === "second");
    return { id, second: selected.at.second };
  };
  const original = follow("first");
  const retargeted = follow("other");
  assert.notEqual(original.id, retargeted.id);
  assert.equal(original.second, retargeted.second);
  assert.deepEqual(follow("detached"), retargeted);
  assert.deepEqual(follow("moved"), { id: retargeted.id, second: 1.75 });
  assert.deepEqual(follow("first"), original);
});

test("session accounting distinguishes a warm zero, failed probe, eviction and wrong-version hit", () => {
  const solved = { "pose.solve": 2 };
  const shared = { "store.sharedHit": 1 };
  assert.deepEqual(sessionParity("cold", "cold", solved), []);
  assert.match(sessionParity("cold", "cold", {})[0]!, /cold pose control/u);
  assert.deepEqual(sessionParity("repeat", "cold", { "stagingCompilation.pose.reuse": 2 }), []);
  assert.match(sessionParity("replacement-warm-a", "cold", solved)[0]!, /unchanged poses/u);
  assert.match(sessionParity("after-eviction", "evicted", solved)[0]!, /evict/u);
  assert.deepEqual(sessionParity("after-eviction", "evicted", { ...solved, "rig.evict": 2 }), []);
  assert.deepEqual(sessionParity("store-shared", "shared", shared), []);
  assert.match(sessionParity("store-shared", "shared", {})[0]!, /missed/u);
  for (const state of ["disabled", "closed", "mismatch"] as const) {
    assert.deepEqual(sessionParity("store-" + state, state, { ...solved, "store.readAttempts": 1 }), []);
    assert.match(sessionParity("store-" + state, state, solved)[0]!, /did not try/u);
    assert.match(sessionParity("store-" + state, state, shared)[0]!, /unexpectedly reused/u);
  }
});

test("session accounting compares publication before finding the first difference in the motion", () => {
  const run = (accepted: boolean) => {
    const trace = sessionTrace();
    trace.record("publication", { success: accepted, value: accepted });
    return trial("limb", { pose: accepted ? 0 : 1 }, trace);
  };
  assert.match(compareSessions(run(true), run(false))[0]!, /publication\[0\]\.success/u);
});

/** Give the same ball a world target in free fall or on two driven slides. */
function stageChoices(support: "free" | "slides" = "free"): IAutoMovieStaging {
  const zero = { x: 0, y: 0, z: 0 };
  const ball: IAutoMovieRigLink = {
    id: "ball", solids: [],
    mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero },
  };
  return {
    type: "staging", id: "choices",
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    tolerance: { distance: 0.001, time: 0.001, angle: 1 },
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "mover",
      ...(support === "slides" && { fixed: true }),
      rig: support === "free" ? { type: "rig", id: "ball", links: [ball] } : {
        type: "rig", id: "rail", links: [{ ...ball, id: "base" }, ball],
        joints: [{
          id: "carriage", parent: "base", child: "ball",
          frame: { position: zero, rotation: { ...zero, w: 1 } },
          motion: { type: "axes", axes: [
            { id: "across", motion: "slide", direction: { ...zero, x: 1 }, range: { least: -2, most: 2 }, rest: 0 },
            { id: "lift", motion: "slide", direction: { ...zero, y: 1 }, range: { least: -1, most: 1 }, rest: 0 },
          ] },
        }],
      },
      start: { in: { type: "world" }, place: { position: zero, rotation: { ...zero, w: 1 } } },
    }],
    statements: [
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      { type: "group", id: "walk", statements: [
        { type: "instant", id: "high3", at: { type: "second", second: 1.7 } },
        { type: "goal", id: "swing3", when: { type: "moment", at: { type: "instant", id: "high3" } },
          aim: { type: "frame", in: { type: "world" },
            frame: { type: "body", body: "mover", ...(support === "slides" && { frame: "ball" }) },
            hold: { x: { type: "held", value: 1 }, y: { type: "held", value: 0.14 },
              z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } } },
      ] },
    ],
  };
}

test("session accounting defers reports and loads until the SDK requests each projection", () => {
  for (const size of [4, 8]) {
    const work = countWork();
    const owner = new compiler.AutoMovieCompiler({ observe: work.observe });
    const fresh = new compiler.AutoMovieCompiler();
    const input = stageChoices();
    const request = { staging: input.id };
    const load = { ...request, second: 1.7, side: "right" as const };
    try {
      const unused = Array.from({ length: size }, (_, i) => ({
        ...structuredClone(input), id: "unused-" + i,
      }));
      assert.ok(owner.replace([...unused, input]).success);
      assert.ok(fresh.replace([structuredClone(input)]).success);
      assert.deepEqual(Object.keys(work.workSinceLast()).filter(key => key.startsWith("stagingCompilation.")), []);
      const motion = owner.staging.motion(request);
      assert.ok(motion.value);
      assert.deepEqual(motion, fresh.staging.motion(request));
      const drawn = work.workSinceLast();
      assert.equal(drawn["stagingCompilation.played.execute"], 1);
      assert.equal(drawn["stagingCompilation.report.execute"] ?? 0, 0);
      assert.equal(drawn["stagingCompilation.reportResult.execute"] ?? 0, 0);
      assert.equal(drawn["stagingCompilation.loadReader.execute"] ?? 0, 0);

      const report = owner.staging.report(request);
      assert.ok(report.value);
      assert.deepEqual(report, fresh.staging.report(request));
      assert.equal(report.value.motion, motion.value.digest);
      const checked = work.workSinceLast();
      assert.equal(checked["stagingCompilation.report.execute"], 1);
      assert.equal(checked["stagingCompilation.reportResult.execute"], 1);
      assert.equal(checked["stagingCompilation.loadReader.execute"] ?? 0, 0);
      assert.equal(checked["stagingCompilation.played.execute"] ?? 0, 0);
      assert.equal(checked["stagingCompilation.pose.execute"] ?? 0, 0);

      const loads = owner.staging.loads(load);
      assert.deepEqual(loads, fresh.staging.loads(load));
      const prepared = work.workSinceLast();
      assert.equal(prepared["stagingCompilation.loadReader.execute"], 1);
      assert.equal(prepared["stagingCompilation.report.execute"] ?? 0, 0);
      assert.equal(prepared["stagingCompilation.played.execute"] ?? 0, 0);
      assert.equal(prepared["stagingCompilation.pose.execute"] ?? 0, 0);
      for (let index = 0; index < size; ++index) {
        assert.deepEqual(owner.staging.report({ ...request }), report);
        assert.deepEqual(owner.staging.loads({ ...load }), loads);
      }
      const repeated = work.workSinceLast();
      assert.equal(repeated["stagingCompilation.reportResult.reuse"], size);
      assert.equal(repeated["stagingCompilation.loadReader.reuse"], size);
      assert.deepEqual(Object.keys(repeated).filter(key => key.endsWith(".execute")), []);
    } finally {
      owner.close();
      fresh.close();
    }
  }
});

test("session accounting keeps an authored free-body target met without gravity across edits", () => {
  const staging = stageChoices();
  const work = countWork();
  const live = new compiler.AutoMovieCompiler({ observe: work.observe });
  const fresh = new compiler.AutoMovieCompiler({ capacity: 0 });
  try {
    const changed = editSession(staging, "limb", 0.28, sdkTrot);
    const digests: string[] = [];
    for (const [input, expectedY] of [[staging, 0.14], [changed, 0.28], [staging, 0.14]] as const) {
      const request = { staging: structuredClone(input) };
      const motion = live.staging.motion(request);
      assert.ok(motion.value);
      assert.deepEqual(motion, fresh.staging.motion(request));
      digests.push(motion.value.digest);
      const report = live.staging.report(request);
      assert.deepEqual(report, fresh.staging.report(request));
      assert.equal(report.value?.motion, motion.value.digest);
      const goal = report.value?.statements.find(({ statement }) => statement.path.join("/") === "walk/swing3");
      assert.ok(goal && goal.answers.length > 0 && goal.answers.every(({ outcome }) => outcome.type === "met"),
        JSON.stringify(goal?.answers));
      // Pure animator: no gravity drop; the free body meets its authored target directly.
      const reader = kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value }).value;
      for (const side of ["left", "right"] as const) {
        const second = 1.7;
        const body = reader.read({ second, side, rates: true }).bodies[0];
        assert.ok(body?.type === "present" && body.velocities);
        const [x, y, z] = body.frames;
        const dx = x! - 1;
        const dy = y! - expectedY;
        const dz = z!;
        assert.ok(dx * dx + dy * dy + dz * dz <= staging.tolerance.distance * staging.tolerance.distance,
          `${side} free ball at ${second} s: ${x}, ${y}, ${z} (expected 1, ${expectedY}, 0)`);
      }
      work.workSinceLast();
      for (const size of [4, 8]) {
        for (let i = 0; i < size; ++i)
          assert.deepEqual(live.staging.motion({ staging: structuredClone(input) }), motion);
        const repeated = work.workSinceLast();
        assert.equal(repeated["stagingCompilation.motionResult.reuse"], size);
        assert.deepEqual(Object.keys(repeated).filter(key => key.endsWith(".execute")), []);
      }
    }
    assert.notEqual(digests[0], digests[1]);
    assert.equal(digests[0], digests[2]);
  } finally {
    live.close();
    fresh.close();
  }
});

test("session accounting doubles retained SDK requests without another pose execution", () => {
  const staging = stageChoices("slides");
  const work = countWork();
  const live = new compiler.AutoMovieCompiler({ observe: work.observe });
  const misses = countWork();
  const evicted = new compiler.AutoMovieCompiler({ observe: misses.observe, capacity: 0 });
  try {
    const request = () => ({ staging: structuredClone(staging) });
    const before = live.staging.motion(request());
    assert.ok(before.value);
    const cold = work.workSinceLast();
    assert.equal(cold["stagingCompilation.motionResult.execute"], 1);
    assert.equal(cold["stagingCompilation.played.execute"], 1);
    assert.ok((cold["stagingCompilation.pose.execute"] ?? 0) > 0);
    for (const size of [4, 8]) {
      for (let index = 0; index < size; ++index) {
        const next = live.staging.motion(request());
        assert.deepEqual(next, before);
        assert.equal(next.value?.digest, before.value.digest);
      }
      const repeated = work.workSinceLast();
      // The SDK answers at the outer projection, before entering played.
      assert.equal(repeated["stagingCompilation.motionResult.reuse"], size);
      assert.deepEqual(Object.keys(repeated).filter(key => key.endsWith(".execute")), []);
    }
    // An observer that reports reuse regardless of the input cannot pass a
    // changed target. Check the resulting motion at the public playback edge.
    const saved = kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion: before.value }).value;
    const ball = before.value.bodies[0]!.rig.links.findIndex(({ id }) => id === "ball");
    assert.ok(ball > 0);
    const sample = (reader: typeof saved, height: number) =>
      (["left", "right"] as const).map((side) => {
        const value = reader.read({ second: 1.7, side, rates: true });
        const body = value.bodies[0];
        assert.ok(body?.type === "present");
        const [x, y, z] = body.frames.subarray(7 * ball, 7 * ball + 3);
        const error = (x! - 1) ** 2 + (y! - height) ** 2 + z! ** 2;
        assert.ok(error <= staging.tolerance.distance ** 2,
          `${side} target height ${height} at 1.7 s: ${x}, ${y}, ${z}`);
        assert.deepEqual(Array.from(body.frames.subarray(0, 3)), [0, 0, 0]);
        return value;
      });
    const origin = saved.read({ second: 0, side: "right" });
    const start = origin.bodies[0];
    assert.ok(start?.type === "present");
    assert.deepEqual(Array.from(start.frames.subarray(7 * ball, 7 * ball + 3)), [0, 0, 0]);
    const initial = sample(saved, 0.14);
    const edit = () => ({ staging: editSession(staging, "limb", 0.28, sdkTrot) });
    const changed = live.staging.motion(edit());
    assert.ok(changed.value);
    assert.notEqual(changed.value.digest, before.value.digest);
    const updated = work.workSinceLast();
    assert.equal(updated["stagingCompilation.played.execute"], 1);
    assert.ok((updated["stagingCompilation.pose.execute"] ?? 0) > 0);
    const revised = kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion: changed.value }).value;
    const moved = sample(revised, 0.28);
    assert.deepEqual(revised.read({ second: 0, side: "right" }), origin);
    assert.notDeepEqual(moved, initial);
    assert.deepEqual(evicted.staging.motion(edit()), changed);
    const coldEdit = misses.workSinceLast();
    assert.equal(coldEdit["stagingCompilation.played.execute"], 1);
    assert.ok((coldEdit["stagingCompilation.pose.execute"] ?? 0) > 0);
    assert.deepEqual(live.staging.motion(request()), before);
    assert.deepEqual(sample(saved, 0.14), initial);
    assert.deepEqual(sample(revised, 0.28), moved);

    // A second owner with zero capacity must actually solve both requests.
    // A disconnected observer cannot establish the retained zero above.
    for (let index = 0; index < 2; ++index) {
      assert.deepEqual(evicted.staging.motion(request()), before);
      const fresh = misses.workSinceLast();
      assert.equal(fresh["stagingCompilation.played.execute"], 1);
      assert.equal(fresh["stagingCompilation.played.evict"], 1);
      assert.equal(fresh["stagingCompilation.motionResult.evict"], 1);
      assert.equal(fresh["stagingCompilation.pose.execute"], cold["stagingCompilation.pose.execute"]);
    }
    for (const [input, motion] of [[request(), before.value], [edit(), changed.value]] as const) {
      const report = live.staging.report(input);
      assert.equal(report.value?.motion, motion.digest);
      const goal = report.value?.statements.find(({ statement }) => statement.path.join("/") === "walk/swing3");
      assert.ok(goal && goal.answers.length > 0);
      for (const { interval, outcome } of goal.answers) {
        assert.deepEqual(interval, { start: 1.7, end: 1.7 });
        assert.equal(outcome.type, "met", JSON.stringify(outcome));
      }
    }
  } finally {
    live.close();
    evicted.close();
  }
});

test("session accounting observes actual published requests through equal origins, a failed edit and closure", () => {
  const staging = stageChoices();
  const owner = new compiler.AutoMovieCompiler();
  const readers = keepSessionReaders();
  let retained: ReturnType<typeof readSession>["read"];
  let first: IMotionRow | undefined;
  const request = (
    session: compiler.AutoMovieCompiler,
    value: sessionRequests.Value,
    add: boolean,
    alternatives: string[] = [staging.id],
  ) => {
    const input = editSession(staging, "limb", value, sdkTrot);
    const trace = sessionTrace();
    trace.record("input", input);
    const read = readSession({ compiler, kinematics }, AutoMovieGeometryCubicPieceOperations.curveKnotSecond,
      session, input, value, "declared", trace, true, add);
    assert.equal(trace.reads("publication").length, value === "unpublished" ? 0 : 1);
    if (value === "missing" || value === "unpublished") {
      assert.ok(!read.result.success);
      assert.deepEqual(read.findings, [...read.result.errors, ...(read.result.warnings ?? [])]);
      if (value === "unpublished") {
        assert.equal(read.result.value, null);
        assert.deepEqual(read.result.errors[0]?.feasible, { kind: "alternatives", values: alternatives });
        assert.equal(read.read, undefined);
        assert.deepEqual(trace.reads("reader"), []);
      } else {
        assert.ok(read.result.value && read.read);
        assert.ok(trace.reads("reader").length > 0);
      }
    }
    if (session === owner) readers.hold(String(value), read, trace);
    return { row: trial("limb", read.result, trace), read: read.read, findings: read.findings };
  };
  try {
    for (const value of ["first", "other", "detached", "moved", "missing", "unpublished", "first"] as const) {
      const fresh = new compiler.AutoMovieCompiler();
      try {
        // A failed motion still publishes its declaration. An unknown name
        // exposes the other names in the session, in declaration order.
        let empty: IMotionRow | undefined;
        if (value === "unpublished") {
          const blank = new compiler.AutoMovieCompiler();
          try {
            empty = request(blank, value, true, []).row;
          } finally {
            blank.close();
          }
          const added = fresh.add(editSession(staging, "limb", "missing", sdkTrot));
          assert.ok(added.success && added.value);
        }
        const reference = request(fresh, value, true);
        const current = request(owner, value, first === undefined);
        if (empty)
          assert.match(compareSessions(empty, current.row, "fresh")[0]!, /answer\.errors\[0\]\.feasible\.values/u);
        assert.deepEqual(compareSessions(reference.row, current.row, "fresh"), []);
        if (value === "other") assert.deepEqual(compareSessions(first!, current.row, "reader"), []);
        assert.deepEqual(current.findings, reference.findings);
        first ??= current.row;
        retained ??= current.read;
        assert.ok(retained);
        const held = sessionTrace();
        retained(held, "retained");
        assert.deepEqual(compareSessions(first, trial("limb", {}, held), "retained"), []);
      } finally {
        fresh.close();
      }
    }
  } finally {
    owner.close();
  }
  assert.ok(first && retained);
  const closed = sessionTrace();
  retained(closed, "closed");
  assert.deepEqual(compareSessions(first, trial("limb", {}, closed), "closed"), []);
  const all = readers.closed(sessionTrace(), () => {});
  assert.deepEqual(all.map(one => one.label), ["first", "other", "detached", "moved", "missing", "first"]);
  assert.equal(all[0]!.hash, all.at(-1)!.hash);

  const restored = new compiler.AutoMovieCompiler();
  const history = keepSessionReaders();
  const capture = sessionTrace();
  try {
    const delivery = readSession({ compiler, kinematics }, AutoMovieGeometryCubicPieceOperations.curveKnotSecond,
      restored, staging, "a", "restored", capture, false, true);
    history.hold("original", delivery, capture);
    assert.ok(delivery.archive);
    assert.equal(delivery.archive.samples.length, capture.reads("reader").length);
    for (const sample of delivery.archive.samples)
      assert.deepEqual(Object.keys(JSON.parse(sample).value), ["motion"]);
    for (const sample of capture.reads("reader"))
      assert.deepEqual(Object.keys(JSON.parse(sample).value), ["motion", "loads"]);
  } finally {
    restored.close();
  }
  const copies = history.closed(sessionTrace(), () => {});
  assert.deepEqual(copies.map(one => one.label), ["original", "original/archive"]);
});

test("session accounting includes publication order while allowing internal events between reads", () => {
  const one = (kinds: string[]) => {
    const capture = sessionTrace();
    for (const kind of kinds) capture.record(kind, { ok: true });
    return trial("limb", {}, capture);
  };
  const normal = one(["input", "publication", "prepared"]);
  assert.deepEqual(compareSessions(normal, one(["input", "target", "publication", "prepared"])), []);
  assert.match(compareSessions(normal, one(["input", "prepared", "publication"]))[0]!, /observations\[1\]/u);
  for (const field of ["publication", "prepared", "archive", "retained", "closed"])
    assert.throws(() => sessionTrace().record(field, { read: () => 1 }), /Project readers/u);
});

test("session accounting puts each limb reference in a separate compiler before either edited history", () => {
  for (const scene of ["limb", "limb-return"]) {
    const batches = sessionRequests(scene);
    const labels = batches.flatMap(({ requests }) => requests.map(({ label }) => label));
    assert.deepEqual(sessions.cases?.({ scene }), labels);
    assert.equal(new Set(labels).size, labels.length);
    for (const prefix of ["", "replacement-"]) {
      const at = batches.findIndex(({ requests }) => requests[0]?.label === prefix + "start-a");
      assert.ok(at > 0);
      const { requests, state } = batches[at]!;
      assert.equal(state, "cold");
      const b = scene === "limb" ? 0.15 : 0.16;
      assert.deepEqual(requests.map(one => one.value),
        ["a", "a", b, "a", "first", "other", "detached", "moved", "missing", "a"]);
      for (const { value } of requests)
        assert.ok(batches.slice(0, at).some(({ requests, state }) =>
          state === "cold" && requests.length === 1 && requests[0]!.value === value));
      assert.deepEqual(batches[at + 1], {
        state: "cold", requests: [{ label: prefix + "fresh-again", value: "a" }],
      });
    }
    assert.deepEqual(batches.slice(-9).map(({ state }) => state),
      ["evicted", "declared", "declared", "populate", "shared", "mismatch", "closed", "disabled", "restored"]);
    for (const { requests } of batches)
      for (const [index, { label }] of requests.entries()) {
        const fields = sessions.required({ ...trial(scene, {}), case: label });
        assert.ok(fields.includes("trace"));
        assert.equal(fields.includes("closed"), index === requests.length - 1);
      }
  }
  for (const scene of ["squat", "slides-held"]) assert.deepEqual(sessions.cases?.({ scene }), ["cold"]);
});

test("session accounting rejects missing squat diagnostics even when the service calls balance", () => {
  const kinds = ["check-in", "check-out", "checked-context", "solve-in", "solve-context",
    "solve-out", "solved-context", "rate-links", "rounds"];
  const run = (omit?: string) => {
    const trace = sessionTrace();
    for (const kind of kinds)
      if (kind !== omit) trace.record(kind, { unit: "bear" });
    return trace.finish({}, digest({}), { checkBase: 1, solvePose: 1, attempts: 1 });
  };
  assert.deepEqual(run().counts, Object.fromEntries(kinds.map(kind => [kind, 1])));
  for (const kind of kinds) assert.throws(() => run(kind), assert.AssertionError, kind);
});

test("session accounting separates bound calls, a local return, a custom solver and a recorded execution", () => {
  const trace = sessionTrace();
  const props = { staging: { statements: [] }, second: 0, side: "right", part: { unknowns: [] } };
  const base = { unit: "one", props };
  const answer = { answer: { success: true, value: { pose: [] } } };
  for (const route of ["local", "custom", "recorded"]) {
    trace.record("pose-bound", { ...base, asked: props });
    if (route === "local") trace.record("pose-local", { ...base, ...answer });
    else {
      trace.record("pose-supplied", base);
      if (route === "custom") trace.record("pose-custom", base);
      else {
        trace.record("pose-input", base);
        trace.record("pose-work", { ...base, version: "a", type: "execute" });
      }
      trace.record("pose-solving", { props });
      if (route === "recorded") {
        trace.record("pose-executed", { ...base, ...answer, version: "a" });
        trace.record("pose-answer", answer);
      }
      trace.record("pose-returned", answer);
    }
    trace.record("pose-widened", answer);
  }
  const counts = {
    "pose.bound": 3, "pose.localHit": 1, "pose.supplied": 2,
    "pose.custom": 1, "pose.lookup": 1, "pose.solve": 2,
    "stagingCompilation.pose.execute": 1, "stagingCompilation.pose.service": 1,
  };
  const { counts: seen } = trace.finish({}, digest({}), {}, counts);
  assert.equal(seen["pose-widened"], 3);
  assert.equal(seen["pose-returned"], 2);
  for (const counter of Object.keys(counts))
    assert.throws(() => trace.finish({}, digest({}), {}, { ...counts, [counter]: 0 }));
});

test("session accounting marks custom, recorded and locally answered poses separately", async () => {
  const files = [
    {
      file: "packages/compiler/src/internal/staging-compilation/registerPasses.ts",
      sites: [
        "const { boundReach, ...input } = props;",
        'return context.service("stagingCompilation.pose", solveOnce, staged(context, props));',
        "return solvePose(context, { unit, props: input });",
      ],
      events: ["pose-supplied", "pose-custom", "pose-returned", "pose-returned"],
    },
    {
      file: "packages/kinematics/src/internal/target-solving/bindPoses.ts",
      sites: [
        "const goal = repeatedGoal(props);",
        "const answer = same ? previous.answer : solvePose(unit, props);",
        "return answer.value === null ? answer : { ...answer, value: widen(answer.value) };",
      ],
      events: ["pose-bound", "pose-local", "pose-widened"],
    },
  ];
  for (const { file, sites, events } of files) {
    for (const selection of [[], ["pose.bound"]]) {
      const markers = await markWorkload("sessions", selection, false);
      assert.ok(markers);
      for (const site of sites) {
        assert.throws(() => markers.instrument(file, sites.filter(one => one !== site).join("\n")), /Unexpected site/u);
        assert.throws(() => markers.instrument(file, [...sites, site].join("\n")), /Unexpected site/u);
      }
      const pristine = sites.join("\r\n");
      const marked = markers.instrument(file, pristine);
      assert.deepEqual([...marked.matchAll(/kind: "(pose-[\w-]+)"/gu)].map(match => match[1]), events);
      assert.throws(() => markers.instrument(file, pristine), /Repeated session source/u);
    }
  }
});

test("session accounting does not infer a warm zero from a missing first solve or a closed cache", () => {
  for (const label of ["fresh-a", "fresh-b", "start-a", "replacement-start-a", "replacement-fresh-again"])
    assert.match(sessionParity(label, "cold", {})[0]!, /cold pose control/u);
  assert.match(sessionParity("store-populate", "populate", {})[0]!, /offer an invariant/u);
  assert.deepEqual(sessionParity("store-populate", "populate", {
    "store.writeAttempts": 1, "store.insertions": 1,
  }), []);
  const left = { "pose.solve": 1, "pose.evict": 1, "store.retainedBytes": 1 };
  assert.match(sessionParity("after-eviction", "evicted", left)[0]!, /zero capacity/u);
});

test("session accounting reports an archive divergence before the subsequent retained read", () => {
  const shot = (byte: number) => {
    const trace = sessionTrace();
    trace.record("prepared", { loads: true });
    trace.record("reader", { value: 1 });
    trace.record("archive", { value: Uint8Array.of(0, byte, 255) });
    trace.record("retained", { value: byte });
    return trial("limb", {}, trace);
  };
  assert.match(compareSessions(shot(3), shot(4))[0]!, /archive\[0\]\.value\.data\.1 \[3,4\]/u);
  assert.deepEqual(compareSessions(shot(3), shot(4), "fresh"), []);
});

test("session accounting charges endpoint reads, rejected axes and narrow distance calls to their owners", async () => {
  const root = "packages/physics/src/internal/clearance/";
  const markers = await markWorkload("sessions", [], false);
  assert.ok(markers);
  const cases = [
    ["proveOverTime", [
      "const { props, links, pairs, closed, open: gape, findings, work } = walk;",
      "++placed;",
      "++placed;",
      "++placed;",
      "const reading: IClearanceEnd = readClearanceEnd(pair, pose, enough, short, work);",
    ], ["overTime", "poses", "poses", "poses", "endpoints"]],
    ["readSolidDistance", ["const { trial, found } = work;"], ["solidDistance"]],
    ["readLinkDistance", ["const { trial, held, best } = work;"], ["linkDistance"]],
    ["sweptApart", [
      "if (cutoff >= Number.MAX_VALUE) return false;",
      "const distance: number = Math.abs(places[i + axis]! - places[j + axis]!);",
      "if (separated) return true;",
      "widths.fill(Infinity, slot, slot + 3);",
    ], ["sweepAttempts", "axes", "sweepExclusions", "projections"]],
  ] as const;
  for (const [owner, statements, names] of cases) {
    const path = root + owner + ".ts";
    for (const site of statements) {
      assert.throws(() => markers.instrument(path, statements.filter(line => line !== site).join("\n")), /Unexpected site/u);
      assert.throws(() => markers.instrument(path, [...statements, site].join("\n")), /Unexpected site/u);
    }
    const source: string = markers.instrument(path, statements.join("\n"));
    assert.deepEqual([...source.matchAll(/name: "clearance\.(\w+)"/gu)].map(match => match[1]), names);
    if (owner === "sweptApart") {
      assert.match(source, /if \(separated\) return \(ownerProbe\.publish\(.*sweepExclusions.*\), true\);/u);
      assert.ok(source.indexOf("sweepAttempts") < source.indexOf("return false;"));
    }
  }
});

test("session accounting freezes each supplied pose before a staging view can be reused", () => {
  const trace = sessionTrace();
  const staging = { data: new Float64Array([0]) };
  const props = { staging, second: 0 };
  trace.record("pose-supplied", { unit: "leg", props });
  staging.data[0] = -0;
  trace.record("pose-supplied", { unit: "leg", props });
  staging.data[0] = 0;
  trace.record("pose-supplied", { unit: "leg", props });
  const { witness } = trace.finish({}, digest({}), {});
  const decoded = JSON.parse(inflateRawSync(Buffer.from(witness, "base64")).toString("utf8"));
  assert.deepEqual(decoded.inputs.map((item: string) => JSON.parse(item).data.data[0]), [0, { $number: "-0" }]);
  assert.deepEqual(decoded.events["pose-supplied"].map((item: string) => JSON.parse(item).props.stagingIndex), [0, 1, 0]);
});

test("session accounting preserves signed zeros and shared inputs while scaling the original person target", () => {
  const hold = { x: { type: "held", value: -0 }, y: { type: "held", value: 0.25 },
    z: { type: "held", value: 0.5 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
  const goal = {
    type: "goal", id: "move",
    when: { type: "moment", at: { type: "instant", id: "now" } },
    aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body: "mover" }, hold },
  } as const;
  const stage: IAutoMovieStaging = {
    type: "staging", id: "person", bodies: [], clearance: null, gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { distance: 0.001, time: 0.001, angle: 1 },
    statements: [
      { ...goal, id: "earlier" },
      { type: "group", id: "motion", statements: [goal, { ...goal, id: "later" }] },
      { type: "instant", id: "now", at: { type: "second", second: 1 } },
    ],
  };
  const before = stringifyObservation(stage);
  const edited = editSession(stage, "person-return", 1.01, sdkTrot);
  assert.equal(stringifyObservation(stage), before);
  assert.equal(edited.statements[0], stage.statements[0]);
  assert.equal(edited.statements[2], stage.statements[2]);
  const group = edited.statements[1];
  assert(group?.type === "group");
  const first = group.statements[0];
  assert(first?.type === "goal" && first.aim.type === "frame");
  assert.equal(first.aim.hold?.x, hold.x);
  assert.equal(first.aim.hold?.z, hold.z);
  assert.deepEqual(first.aim.hold?.y, { type: "held", value: 0.25 * 1.01 });
  const later = group.statements[1];
  assert(later?.type === "goal" && later.aim.type === "frame");
  assert.equal(later.aim.hold, hold);
});

test("session accounting identifies which history omitted a null reader observation", () => {
  const trace = sessionTrace();
  trace.record("reader", null);
  const present = trial("limb", {}, trace);
  const missing = trial("limb", {});
  for (const phase of ["reader", "retained", "closed"] as const)
    assert.match(compareSessions(missing, missing, phase)[0]!, /missing samples on both sides/u);
  assert.match(compareSessions(present, missing, "reader")[0]!, /reader\[0\] \[null,\{"\$missing":true\}\]/u);
  assert.match(compareSessions(missing, present, "reader")[0]!, /reader\[0\] \[\{"\$missing":true\},null\]/u);
});

test("session accounting labels restored and shared hits with the request being served", async () => {
  const markers = await markWorkload("sessions", [], false);
  assert.ok(markers);
  const file = "packages/compiler/src/internal/records/runRecord.ts";
  const hit = (test: string) => [
    "if (" + test + ") {",
    ...(test === "saved" ? [] : ["  try {"]),
    "  store.observe?.(",
    '    workOf(record, "reuse", place.forest.revision, place.entry),',
    "  );",
    ...(test === "saved" ? [] : ["  } catch (error) { discardIfEmpty(); throw error; }"]),
    "}",
  ].join("\r\n");
  const sites = [
    "saved = restoreAnswer(request, record.query, version, place);",
    hit("saved"),
    hit("shared !== undefined"),
    'workOf({ ...record, key }, "execute", place.forest.revision, place.entry);',
    "return record.query.execute(request.context, liveKey, before?.value);",
  ];
  for (const site of sites) {
    assert.throws(() => markers.instrument(file, sites.filter(line => line !== site).join("\n")));
    assert.throws(() => markers.instrument(file, [...sites, site].join("\n")));
  }
  assert.throws(() => markers.instrument(file, sites.join("\n").replace("try {", "")), /sharedHit/u);
  const marked = markers.instrument(file, sites.join("\n"));
  assert.equal(marked.split("store.restoreAttempts").length, 2);
  assert.match(marked, /try \{\s*ownerProbe\.publish\(\{ name: "store.sharedHit"/u);
  assert.equal(marked.split("store.restoredHit").length, 2);
  assert.equal(marked.split("store.sharedHit").length, 2);
  for (const answer of ["saved.answer", "shared"])
    assert(marked.includes("key: asked?.live ?? record.key, version, answer: " + answer));
  assert(marked.includes('workOf({ ...record, key, version }, "execute"'));
  assert.equal(marked.split("record.query.execute(").length, 2);
});

test("session accounting edits only the four departure clearances on the published dog", () => {
  const session = new compiler.AutoMovieCompiler();
  try {
    const { staging, declarations } = createCast(session, {
      archetypes, sdkCruise, sdkDrive, sdkFrames, sdkStage, sdkTrot, sdkWalk,
      person: sdkBody("unused"),
      car: () => assert.fail("A dog must not request a vehicle"),
    }, "dog", 1);
    assert.deepEqual(declarations.map(one => one.id), ["dog"]);
    const dog = staging.bodies.find(body => body.id === "dog-0");
    assert.deepEqual(dog?.rig, { type: "reference", target: "part-model", id: "dog" });
    assert.equal(dog?.start?.velocity?.linear?.z, 2.69);
    const source = declarations[0]!.type === "part-model"
      ? { target: "part-model" as const, id: "dog" }
      : "dog";
    const entity = session.model.product(source, { type: "entity" });
    assert.ok(entity.success);
    if (declarations[0]!.type === "part-model") assert.equal(entity.value, null);
    else assert.ok(entity.value);
    const change = editSession(staging, "dog", 0.05, sdkTrot);
    const contacts = (input: IAutoMovieStaging) => {
      const trot = input.statements.find(one => one.id === "dog-0Trots");
      assert.ok(trot?.type === "group");
      const way = trot.statements.find(one => one.id === "way");
      assert.ok(way?.type === "group");
      const cycle = way.statements.find(one => one.id === "pass");
      assert.ok(cycle?.type === "cycle");
      assert.deepEqual(cycle.until, { type: "passes", count: 5 });
      return cycle.members.flatMap(member => member.statements.filter(one => one.type === "relation"));
    };
    const before = contacts(staging);
    const after = contacts(change);
    assert.deepEqual(before.map(one => one.id), ["leftFore0", "rightHind0", "rightFore0", "leftHind0"]);
    assert.deepEqual(before.map(one => one.begin?.clear), [0.04, 0.04, 0.04, 0.04]);
    assert.deepEqual(after.map(one => one.begin?.clear), [0.05, 0.05, 0.05, 0.05]);
    assert.deepEqual(after.map(one => ({ ...one, begin: { ...one.begin, clear: 0.04 } })), before);
    assert.deepEqual(editSession(change, "dog", 0.04, sdkTrot), staging);
    assert.strictEqual(change.bodies, staging.bodies);
    for (const [index, statement] of staging.statements.entries())
      if (statement.id !== "dog-0Trots") assert.strictEqual(change.statements[index], statement);
  } finally {
    session.close();
  }
});

test("session accounting repeats the dog clearance edit from independent controls after replacement", () => {
  const batches = sessionRequests("dog");
  assert.deepEqual(batches.slice(0, 3).map(batch => batch.requests.map(one => one.value)), [["a"], [0.05], ["missing"]]);
  for (const start of ["start-a", "replacement-start-a"]) {
    const sequence = batches.find(batch => batch.requests[0]?.label === start);
    assert.equal(sequence?.state, "cold");
    assert.deepEqual(sequence?.requests.map(one => one.value), ["a", "a", 0.05, "a", "missing", "a"]);
  }
});
