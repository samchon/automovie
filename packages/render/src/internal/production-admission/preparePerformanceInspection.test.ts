import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { stageOne } from "../test/render/stageOne";
import { preparePerformanceInspection } from "./preparePerformanceInspection";
import { prepareDiagnosticFrame } from "./prepareDiagnosticFrame";
import { projectInspectionWindows } from "./projectInspectionWindows";
import { projectAttentionSpans } from "./projectAttentionSpans";

describe("preparePerformanceInspection", (): void => {
  test("reports a missing performer instead of certifying an empty observation", (): void => {
    const production = createTestProduction([{ shot: "studio", duration: 4 }]);
    const read = preparePerformanceInspection({
      source: { entryId: "play-0" },
      attention: {
        subjects: ["missing"],
        interval: { start: 0, end: 4 },
        holds: [{ subject: "missing", start: 1, end: 2 }],
      },
      paths: { missing: "actor.missing" },
    }, production, prepareDiagnosticFrame(30, 4)).diagnostics;
    const refused = read(2);
    assert.ok(refused.findings.length > 0);
    assert.ok(refused.findings.every((finding) => finding.source?.reason === finding.message));
    assert.ok(refused.findings.some(isBlockingInspectionFinding));
  });

  test("judges any body of a staged play on its compiled motion", (): void => {
    // A mast whose arm keeps still for 8 s. The play shows its seconds 1 to 3.
    const motion = stageOne({ links: ["mast", "arm"], joints: [{
      id: "hinge", parent: "mast", child: "arm",
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "x", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
    }] }, [{ times: [0, 8], coefficients: [0, 0, 0, 0] }]);
    const production = stageTestProduction(
      createTestProduction([{ shot: "yard", start: 1, duration: 2 }]), { "play-0": { bodies: ["body"], motion } });
    const { custody, diagnostics } = preparePerformanceInspection({
      source: { entryId: "play-0" },
      attention: { subjects: ["body"], interval: { start: 0, end: 8 }, period: 0.5 },
      paths: { body: "crane" },
    }, production, prepareDiagnosticFrame(24, 2));
    assert.deepEqual(custody.windows, []);
    const { findings } = diagnostics(1);
    assert.deepEqual(findings.map(({ code, paths, witness }) => [code, paths, witness.interval, witness.rank]),
      [["attention-pose", ["crane"], { start: 0, end: 2 }, 8]]);
    const missing = preparePerformanceInspection({
      source: { entryId: "play-0" }, attention: { subjects: ["horse"], interval: { start: 0, end: 8 } }, paths: {},
    }, production, prepareDiagnosticFrame(24, 2)).diagnostics(1);
    assert.ok(missing.findings.length > 0);
    assert.ok(missing.findings.every(({ check }) => check === "performance-admission"));
  });

  test("projects the same observations independently through trimmed and retimed occurrences", (): void => {
    const production = createTestProduction([
      { shot: "a", start: 1, duration: 4, rate: 2 },
      { shot: "b", start: 2, duration: 4, rate: 1 },
    ]);
    const hold = {
      interval: { start: 1, end: 6 }, prop: "ball", carrier: "stiff", site: "gripRight",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      moving: false, bone: "rightHand",
    } as const;
    const source = {
      interval: { start: 0, end: 8 },
      custody: [hold, { ...hold, bone: null }, { ...hold, interval: { start: 7, end: 8 } }],
    };
    const observations = [{
      subject: "stiff", start: 1, end: 6, duration: 5, limit: 1.5, point: { x: 0, y: 1.38, z: 0 },
    }];
    const frameAt = prepareDiagnosticFrame(24, 6);
    for (const [entryId, start, end, terminal] of [
      ["play-0", 0, 2, false], ["play-1", 2, 6, true],
    ] as const) {
      const result = projectInspectionWindows(source, observations, { production, entryId });
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.windows, (["rightHand", null] as const).map((bone) => ({
        prop: "ball", carrier: "stiff", bone, start, end, endInclusive: terminal,
      })));
      const read = projectAttentionSpans(result.spans, { stiff: "actor.stiff" }, frameAt);
      const witness = read(end, undefined, true).findings[0]!.witness;
      assert.deepEqual(witness.interval, { start, end });
      assert.equal(witness.rank, 5);
      assert.deepEqual(witness.point, terminal ? observations[0]!.point : undefined);
      assert.deepEqual(witness.time, terminal ? { filmTime: end } : undefined);
    }
    const uncut = projectInspectionWindows(source, [{ ...observations[0]!, end: 5, duration: 4 }], {
      production, entryId: "play-0",
    });
    assert.equal(uncut.spans[0]?.clipped, false);
    assert.equal(uncut.windows[0]?.endInclusive, false);
  });

  test("never moves a discarded witness onto a cut", (): void => {
    const read = projectAttentionSpans([{
      subject: "stiff", start: 1, end: 2, duration: 3, limit: 1.5, clipped: true,
      point: { x: 0, y: 1.38, z: 0 },
    }], { stiff: "actor.stiff" }, prepareDiagnosticFrame(30, 4));
    const witness = read(2).findings[0]!.witness;
    assert.deepEqual(witness.interval, { start: 1, end: 2 });
    assert.equal(witness.time, undefined);
    assert.equal(witness.point, undefined);
    assert.deepEqual(read(0).findings, []);
  });

  test("shows the nonblocking warning over its span and the marker only at its witness", (): void => {
    const read = projectAttentionSpans([{
      subject: "stiff", start: 0, end: 4, duration: 4, limit: 1.5,
      point: { x: 0, y: 1.38, z: 0 },
    }], { stiff: "actor.stiff" }, prepareDiagnosticFrame(30, 4));
    const endSample = read(4);
    assert.equal(endSample.findings.length, 1);
    const finding = endSample.findings[0]!;
    assert.equal(finding.check, "acting-rhythm");
    assert.equal(finding.code, "attention-pose");
    assert.equal(finding.category, "warning");
    assert.equal(finding.confidence, "confirmed");
    assert.deepEqual(finding.paths, ["actor.stiff"]);
    assert.equal(isBlockingInspectionFinding(finding), false);
    assert.deepEqual(finding.witness.interval, { start: 0, end: 4 });
    assert.ok(finding.witness.point !== undefined);

    const midSample = read(2);
    assert.equal(midSample.findings.length, 1);
    assert.equal(midSample.findings[0]!.witness.point, undefined);
    assert.deepEqual(finding.witness.measurements, [{ name: "duration", value: 4, limit: 1.5, unit: "s" }]);
    assert.equal(read(119 / 30, undefined, true).findings[0]!.witness.point, undefined);
    assert.deepEqual(read(119 / 30).findings, endSample.findings);
    assert.equal(read(3, { start: 3, end: 4 }).findings[0]!.witness.point, undefined);
    assert.deepEqual(read(4, { start: 4, end: 4.1 }).findings, endSample.findings);
  });
});
