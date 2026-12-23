import assert from "node:assert/strict";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { describe, test } from "vitest";

import { mergeInspectionPackets } from "./mergeInspectionPackets";

describe("mergeInspectionPackets", (): void => {
  function packet(
    scope: string,
    check: string,
  ): IAutoMovieInspectionDiagnostics {
    return {
      scope,
      time: { filmTime: 0.5 },
      findings: [
        {
          check,
          key: "crank",
          code: "gap",
          paths: ["crank"],
          category: "warning",
          confidence: "confirmed",
          message: `${check} of the crank`,
          witness: {},
        },
      ],
      coverage: [{ check, key: "crank", required: false, success: true }],
    };
  }

  test("keeps every finding and coverage row under the first scope", (): void => {
    const merged: IAutoMovieInspectionDiagnostics | undefined =
      mergeInspectionPackets([
        packet("shot/a", "gap"),
        { ...packet("other", "wear"), model: { pose: "p", parts: [] } },
      ]);
    assert.equal(merged?.scope, "shot/a");
    assert.deepEqual(merged?.model, { pose: "p", parts: [] });
    assert.deepEqual(
      merged?.findings.map(({ check }): string => check),
      ["gap", "wear"],
    );
    assert.deepEqual(
      merged?.coverage.map(({ check }): string => check),
      ["gap", "wear"],
    );
  });

  test("gives a single packet as it is and none for none", (): void => {
    const one: IAutoMovieInspectionDiagnostics = packet("shot/a", "gap");
    assert.equal(mergeInspectionPackets([one]), one);
    assert.equal(mergeInspectionPackets([]), undefined);
  });

  test("refuses two answers for one obligation", (): void => {
    assert.throws(
      (): unknown =>
        mergeInspectionPackets([packet("a", "gap"), packet("b", "gap")]),
      /answer for the check "gap" of "crank"/u,
    );
  });
});
