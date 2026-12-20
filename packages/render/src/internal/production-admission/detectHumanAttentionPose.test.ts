import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { createTestProduction } from "../test/engine/createTestProduction";
import { detectHumanAttentionPose } from "./detectHumanAttentionPose";
import { prepareDiagnosticFrame } from "./prepareDiagnosticFrame";
import { projectAttentionSpans } from "./projectAttentionSpans";

describe("detectHumanAttentionPose", (): void => {
  test("reports a missing performer instead of certifying an empty observation", (): void => {
    const production = createTestProduction([{ shot: "studio", duration: 4 }]);
    const performance = production.performance("play-0");
    assert.ok(performance.success);
    const read = detectHumanAttentionPose({
      input: {
        performance: performance.value,
        subjects: ["missing"],
        interval: { start: 0, end: 4 },
        holds: [{ subject: "missing", start: 1, end: 2 }],
      },
      paths: { missing: "actor.missing" },
    }, prepareDiagnosticFrame(30, 4));
    const refused = read(2);
    assert.ok(refused.findings.length > 0);
    assert.ok(refused.findings.every((finding) => finding.source?.reason === finding.message));
    assert.ok(refused.findings.some(isBlockingInspectionFinding));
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
