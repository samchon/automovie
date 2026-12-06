import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_VERDICT_BOUNDS } from "./HUMAN_VERDICT_BOUNDS";
import { inspectHumanVerdictReportGroups } from "./inspectHumanVerdictReportGroups";

describe("inspectHumanVerdictReportGroups", () => {
  const performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[] = [
    { subject: "a", path: "actors/a", airborne: false },
    { subject: "b", path: "actors/b", airborne: true },
  ];

  test("marks floored bounds excluded only for airborne performers and adds pair partner coverage", () => {
    const report: IAutoMovieMotionHumanVerdicts.IReport = {
      pass: true,
      frames: 10,
      findings: [],
    };
    const packet = inspectHumanVerdictReportGroups(report, performers);
    assert.deepEqual(packet.findings, []);
    // 2 performers * 16 bounds + 1 pair = 33 coverage rows.
    assert.equal(packet.coverage.length, 2 * HUMAN_VERDICT_BOUNDS.length + 1);
    const flooredCount: number = HUMAN_VERDICT_BOUNDS.filter(({ floored }) => floored).length;
    const excludedA = packet.coverage.filter((c) => c.key === "a" && c.type === "excluded");
    const excludedB = packet.coverage.filter((c) => c.key === "b" && c.type === "excluded");
    assert.equal(excludedA.length, 0);
    assert.equal(excludedB.length, flooredCount);
    assert.ok(packet.coverage.some((c) => c.check === "human-partner" && c.key === "a+b"));
  });

  test("keeps the worst finding (highest value, earliest tie-break) per check and subject, and throws on unknown subjects", () => {
    const report: IAutoMovieMotionHumanVerdicts.IReport = {
      pass: false,
      frames: 10,
      findings: [
        { check: "jump", subject: "a", act: "walk", instance: 0, where: "leftHand", time: 0.8, value: 0.02, limit: 0.005 },
        { check: "jump", subject: "a", act: "walk", instance: 0, where: "rightHand", time: 0.4, value: 0.02, limit: 0.005 },
        { check: "jump", subject: "a", act: "walk", instance: 0, where: "head", time: 0.9, value: 0.01, limit: 0.005 },
      ],
    };
    const packet = inspectHumanVerdictReportGroups(report, performers);
    assert.equal(packet.findings.length, 1);
    assert.equal(packet.findings[0]!.witness.measurements[1]!.value, 0.4);
    assert.ok(packet.findings[0]!.message.includes("(rightHand)"));

    assert.throws(
      () =>
        inspectHumanVerdictReportGroups(
          {
            pass: false,
            frames: 1,
            findings: [
              { check: "jump", subject: "ghost", act: "walk", instance: 0, where: "head", time: 0, value: 0.1, limit: 0.005 },
            ],
          },
          performers,
        ),
      /names no performer or pair/,
    );
  });
});
