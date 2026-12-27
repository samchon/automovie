import * as compiler from "@automovie/compiler";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStaging } from "@automovie/interface";
import * as kinematics from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { SDK_STAGE_TOLERANCE } from "./SDK_STAGE_TOLERANCE.ts";
import { compareTrials } from "./compareTrials.ts";
import { countWork } from "./countWork.ts";
import { digest } from "./digest.ts";
import { groupCases } from "./groupCases.ts";
import { keepSessionReaders } from "./keepSessionReaders.ts";
import { readSession } from "./readSession.ts";
import { sessionTrace } from "./sessionTrace.ts";
import { sessions } from "./sessions.ts";
import { withCompiler } from "./withCompiler.ts";

function deliver(owner: compiler.AutoMovieCompiler, x: number) {
  const staging: IAutoMovieStaging = {
    type: "staging", id: "stand", clearance: null,
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: SDK_STAGE_TOLERANCE,
    bodies: [{
      id: "post", fixed: true,
      rig: { type: "rig", id: "post", links: [{ id: "base", mass: null, solids: [] }] },
      start: { in: { type: "world" }, place: {
        position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } },
    }],
    statements: [{ type: "instant", id: "stop", at: { type: "second", second: 2 } }],
    end: { type: "instant", id: "stop" },
  };
  const trace = sessionTrace();
  trace.record("input", staging);
  const delivery = readSession(
    { compiler, kinematics }, AutoMovieGeometryCubicPieceOperations.curveKnotSecond,
    owner, staging, "a", "restored", trace, false, true,
  );
  assert.deepEqual(delivery.findings, []);
  assert.ok(delivery.archive && delivery.readerHash);
  const live = trace.reads("reader");
  const archive = delivery.archive;
  // Both sides of the end, start and midpoint, then three visits to each endpoint.
  for (const samples of [live, archive.samples]) {
    assert.equal(samples.length, 18);
    for (const sample of samples) {
      const body = JSON.parse(sample).value.motion.bodies[0];
      assert.equal(body.type, "present");
      assert.ok(Math.abs(body.frames.data[0] - x) <= staging.tolerance.distance);
    }
  }
  return { staging, trace, delivery, live, hash: delivery.readerHash, archive };
}

test("archive editions retain only the first live control and replay every pair once after close", () => {
  for (const size of [2, 4]) {
    const work = countWork();
    const readers = keepSessionReaders();
    const expected: { label: string; hash: string }[] = [];
    const events: string[] = [];
    withCompiler(compiler, (owner) => {
      for (let x = 1; x <= size; ++x) {
        const { trace, delivery, live, hash, archive } = deliver(owner, x);
        const label = "edit-" + x;
        expected.push({ label, hash }, { label: label + "/archive", hash: archive.hash });
        events.push(JSON.stringify({ label }), ...live,
          JSON.stringify({ label: label + "/archive" }), ...archive.samples);
        assert.equal(work.workSinceLast()["stagingCompilation.played.execute"], 1);
        readers.hold(label, delivery, trace);
        let charges = 0;
        assert.equal(readers.retained(trace, () => { ++charges; }), expected[0]!.hash);
        assert.equal(charges, 18);
        assert.deepEqual(trace.reads("retained"), events.slice(1, 19));
        assert.deepEqual(work.workSinceLast(), {});
      }
    }, work.observe);
    work.workSinceLast();
    const closed = sessionTrace();
    let charges = 0;
    assert.deepEqual(readers.closed(closed, () => { ++charges; }), expected);
    assert.equal(charges, 36 * size);
    const unused = (): never => assert.fail("A released reader ran again");
    assert.deepEqual(readers.closed(closed, unused), []);
    assert.equal(readers.retained(closed, unused), undefined);
    assert.deepEqual(closed.reads("closed"), events);
    assert.deepEqual(work.workSinceLast(), {});
  }
});

test("archive editions with the same missing closed evidence cannot support a comparison", () => {
  const readers = keepSessionReaders();
  const { staging, trace, delivery } = withCompiler(compiler, (owner) => deliver(owner, 1), undefined);
  readers.hold("archive", delivery, trace);
  const retainedReaderHash = readers.retained(trace, ms => { delivery.stages.retainedReadMs += ms; });
  const closed = sessionTrace();
  let closedReadMs = 0;
  const samples = readers.closed(closed, ms => { closedReadMs += ms; });
  assert.deepEqual(samples.map(one => one.label), ["archive", "archive/archive"]);
  const input = { scene: "limb" };
  const row: IMotionRow = {
    workload: "sessions", input, case: "archive", outcome: "measured", storeState: "restored",
    inputHash: digest(staging), outputHash: delivery.outputHash, findings: delivery.findings,
    readerHash: delivery.readerHash, retainedReaderHash,
    trace: trace.finish(delivery.result, delivery.outputHash, {}),
    closed: closed.finish(samples, digest(samples), {}),
    timing: delivery.timing, stages: delivery.stages, observationMs: delivery.observationMs,
    setupMs: 0, editInputMs: 0, throughDeliveryMs: 0, releaseMs: 0, throughReleaseMs: 0, closedReadMs,
    sharedBytes: 0, sharedEntries: 0, rss: 0, processPeakRssBytes: 0,
    sessionHeapDelta: { openBytes: 0, heldBytes: 0, closedBytes: 0 },
  };
  function compare(change: Partial<IMotionRow>) {
    const cases = groupCases("sessions", [{ input, labels: ["archive"] }],
      (["base", "head"] as const).map(version => ({ version, repeat: 1, rows: [{ ...row, ...change }] })), 1);
    return compareTrials(sessions, cases, undefined, false, () => assert.fail("Unexpected module read"))[0]!;
  }
  assert.deepEqual(compare({}).verdict, { status: "equal", faults: [] });
  for (const [start, count] of [[19, 19], [21, 1]] as const) {
    const damaged = sessionTrace();
    for (const [i, event] of closed.reads("closed").entries()) {
      if (i >= start && i < start + count) continue;
      const { label, second, side, value } = JSON.parse(event);
      if (label !== undefined) damaged.record("closed", { label });
      else damaged.recordRead("closed", second, side, JSON.stringify(value));
    }
    const result = compare({ closed: damaged.finish(samples, digest(samples), {}) });
    assert.equal(result.verdict.status, "fault");
    assert.match(result.verdict.faults[0]!, /closed\.answer\[1\].*\/archive/u);
    assert.deepEqual(result.columns, {});
    assert.deepEqual(result.ratios, {});
  }
  const lost = compare({ stages: { ...delivery.stages, restoredReadMs: undefined, retainedReadMs: undefined } });
  assert.deepEqual(lost.verdict.faults, ["base", "head"].flatMap(side => [
    side + ", trial 1: missing or invalid stages.restoredReadMs",
    side + ", trial 1: missing or invalid stages.retainedReadMs",
  ]));
  assert.deepEqual(lost.columns, {});
  assert.deepEqual(lost.ratios, {});
});
