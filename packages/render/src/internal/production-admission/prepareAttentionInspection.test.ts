import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { stageOne } from "../test/render/stageOne";
import { prepareAttentionInspection } from "./prepareAttentionInspection";
import { prepareDiagnosticFrame } from "./prepareDiagnosticFrame";
import { projectAttentionSpans } from "./projectAttentionSpans";

/** A mast whose arm keeps still for 8 s. */
function mast(): ReturnType<typeof stageOne> {
  return stageOne({ links: ["mast", "arm"], joints: [{
    id: "hinge", parent: "mast", child: "arm",
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "x", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }] }, [{ times: [0, 8], coefficients: [0, 0, 0, 0] }]);
}

describe("prepareAttentionInspection", (): void => {
  test("shows where any body keeps still on the trim and rate of its play", (): void => {
    // The first play shows the seconds 1 to 5 at double rate, the second one 2 to 8.
    const motion = mast();
    const production = stageTestProduction(createTestProduction([
      { shot: "a", start: 1, duration: 4, rate: 2 }, { shot: "b", start: 2, duration: 6, rate: 1 },
    ]), { "play-0": { bodies: ["body"], motion }, "play-1": { bodies: ["body"], motion } });
    for (const [entryId, start, end, whole] of [["play-0", 0, 2, false], ["play-1", 2, 8, true]] as const) {
      const { findings } = prepareAttentionInspection({
        entryId, subjects: ["body"], interval: { start: 0, end: 8 }, paths: { body: "crane" },
      }, production, prepareDiagnosticFrame(24, 8))(end, undefined, true);
      assert.deepEqual(findings.map(({ code, paths, witness }) => [code, paths, witness.interval, witness.rank, witness.time !== undefined]),
        [["attention-pose", ["crane"], { start, end }, 8, whole]]);
    }
  });

  test("names a body that the staging does not have and a play without a staging", (): void => {
    const production = stageTestProduction(
      createTestProduction([{ shot: "yard", start: 1, duration: 2 }]),
      { "play-0": { bodies: ["body"], motion: mast() } },
    );
    const asked = { subjects: ["horse"], interval: { start: 0, end: 8 }, paths: {} };
    // Every play of the film has a staging, so only a play that it lacks has none.
    for (const entryId of ["play-0", "play-1"]) {
      const { findings } = prepareAttentionInspection(
        { ...asked, entryId }, production, prepareDiagnosticFrame(24, 2),
      )(1);
      assert.ok(findings.length > 0);
      assert.ok(findings.every(({ check, source, message }) => check === "attention-admission" && source?.reason === message));
    }
  });

  test("preserves valid subject attention spans alongside unknown subject errors", (): void => {
    const production = stageTestProduction(
      createTestProduction([{ shot: "yard", start: 2, duration: 6, rate: 1 }]),
      { "play-0": { bodies: ["body"], motion: mast() } },
    );
    const { findings } = prepareAttentionInspection(
      { entryId: "play-0", subjects: ["body", "horse"], interval: { start: 0, end: 8 }, paths: { body: "crane" } },
      production,
      prepareDiagnosticFrame(24, 6),
    )(6, undefined, true);
    assert.ok(findings.some(({ check, category, source }) =>
      check === "attention-admission" && category === "error" && source?.path === "$input.subjects[1]",
    ));
    assert.ok(findings.some(({ code, category, paths }) =>
      code === "attention-pose" && category === "warning" && paths[0] === "crane",
    ));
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
