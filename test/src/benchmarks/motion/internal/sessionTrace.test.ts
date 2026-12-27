import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { inflateRawSync } from "node:zlib";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";
import { compareRows } from "./compareRows.ts";
import { compareSessions } from "./compareSessions.ts";
import { describeWitness } from "./describeWitness.ts";
import { digest } from "./digest.ts";
import { markWorkload } from "./markWorkload.ts";
import { sampleSession } from "./sampleSession.ts";
import { sessionTrace } from "./sessionTrace.ts";
import { sessions } from "./sessions.ts";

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
  const request = (second: number) => {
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
  const source = "const { record, answer } = find(request, frame, query, asked);";
  assert.throws(() => counted.instrument(file, ""));
  assert.throws(() => counted.instrument(file, source + source));
  const marked = counted.instrument(file, source);
  assert.equal(marked.split(source).length, 2);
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
