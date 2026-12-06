import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import type { IInspectorDiagnosticSeen } from "./IInspectorDiagnosticSeen";
import { rememberInspectorDiagnosticSample } from "./rememberInspectorDiagnosticSample";

describe("rememberInspectorDiagnosticSample", (): void => {
  test("reports a film second once per finding", (): void => {
    const recent: IInspectorDiagnosticSeen[] = [];
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1 }), true);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1 }), false);
    assert.equal(rememberInspectorDiagnosticSample(recent, "b", { filmTime: 1 }), true);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 2 }), true);
    assert.deepEqual(recent, [
      { key: "a", kind: "second", seconds: 1 },
      { key: "b", kind: "second", seconds: 1 },
      { key: "a", kind: "second", seconds: 2 },
    ]);
  });

  test("extends a frame range by its next frame and refuses frames inside it", (): void => {
    const recent: IInspectorDiagnosticSeen[] = [];
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1, outputFrame: 30 }), true);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1.03, outputFrame: 31 }), true);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1.07, outputFrame: 32 }), true);
    assert.deepEqual(recent, [{ key: "a", kind: "frames", first: 30, last: 32 }]);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1.03, outputFrame: 31 }), false);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 2, outputFrame: 60 }), true);
    assert.deepEqual(recent[1], { key: "a", kind: "frames", first: 60, last: 60 });
  });

  test("keeps frame and second samples apart", (): void => {
    const recent: IInspectorDiagnosticSeen[] = [];
    rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1, outputFrame: 30 });
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 1 }), true);
    rememberInspectorDiagnosticSample(recent, "b", { filmTime: 1 });
    assert.equal(rememberInspectorDiagnosticSample(recent, "b", { filmTime: 1, outputFrame: 30 }), true);
  });

  test("forgets the oldest entry beyond 128", (): void => {
    const recent: IInspectorDiagnosticSeen[] = [];
    for (let second: number = 0; second <= 128; ++second)
      rememberInspectorDiagnosticSample(recent, "a", { filmTime: second });
    assert.equal(recent.length, 128);
    assert.deepEqual(recent[0], { key: "a", kind: "second", seconds: 1 });
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 0 }), true);
    assert.equal(rememberInspectorDiagnosticSample(recent, "a", { filmTime: 128 }), false);
  });
});
