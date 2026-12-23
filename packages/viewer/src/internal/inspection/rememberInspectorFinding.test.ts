import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { rememberInspectorFinding } from "./rememberInspectorFinding";

describe("rememberInspectorFinding", (): void => {
  test("knows a second again only for the same finding", (): void => {
    const seen: Map<string, IInspectorDiagnosticLog.ISeen> = new Map();
    assert.equal(rememberInspectorFinding(seen, "a", { filmTime: 1 }, undefined), "new");
    assert.equal(rememberInspectorFinding(seen, "a", { filmTime: 1 }, undefined), "known");
    assert.equal(rememberInspectorFinding(seen, "b", { filmTime: 1 }, undefined), "new");
    assert.equal(rememberInspectorFinding(seen, "a", { filmTime: 2 }, undefined), "new");
    assert.deepEqual(seen.get("a"), { frames: [], seconds: [[1, 1], [2, 2]] });
  });

  test("holds the moments between two linked samples of one incident", (): void => {
    const seen: Map<string, IInspectorDiagnosticLog.ISeen> = new Map();
    rememberInspectorFinding(seen, "a", { filmTime: 1 }, undefined);
    assert.equal(rememberInspectorFinding(seen, "a", { filmTime: 1.5 }, { filmTime: 1 }), "extended");
    assert.equal(rememberInspectorFinding(seen, "a", { filmTime: 1.25 }, undefined), "known");
  });

  test("joins neighboring frames and leaves separate incidents apart", (): void => {
    const seen: Map<string, IInspectorDiagnosticLog.ISeen> = new Map();
    for (const frame of [...range(10, 20), ...range(40, 50)])
      rememberInspectorFinding(seen, "a", { filmTime: frame / 30, outputFrame: frame }, undefined);
    assert.deepEqual(seen.get("a"), { frames: [[10, 20], [40, 50]], seconds: [] });
  });

  test("keeps frame and second samples apart", (): void => {
    const seen: Map<string, IInspectorDiagnosticLog.ISeen> = new Map();
    rememberInspectorFinding(seen, "a", { filmTime: 1, outputFrame: 30 }, undefined);
    assert.equal(
      rememberInspectorFinding(seen, "a", { filmTime: 1.5 }, { filmTime: 1, outputFrame: 30 }),
      "new",
    );
    assert.deepEqual(seen.get("a"), { frames: [[30, 30]], seconds: [[1.5, 1.5]] });
  });

  test("forgets none of any number of findings", (): void => {
    const seen: Map<string, IInspectorDiagnosticLog.ISeen> = new Map();
    for (const expected of ["new", "known"] as const)
      for (const index of range(1, 500))
        assert.equal(
          rememberInspectorFinding(seen, `hoof ${index}`, { filmTime: 1, outputFrame: 30 }, undefined),
          expected,
        );
  });

  function range(first: number, last: number): number[] {
    return Array.from(
      { length: last - first + 1 },
      (_: unknown, index: number): number => first + index,
    );
  }
});
