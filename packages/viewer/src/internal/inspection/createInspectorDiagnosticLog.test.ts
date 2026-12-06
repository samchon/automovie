import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";

describe("createInspectorDiagnosticLog", (): void => {
  test("starts each log empty with its own history", (): void => {
    const report: Pick<IAutoMovieViewerInspectorScene.IReport, "diagnosticIncident"> = {};
    const first: IInspectorDiagnosticLog = createInspectorDiagnosticLog(report);
    const second: IInspectorDiagnosticLog = createInspectorDiagnosticLog(report);
    assert.equal(first.report, report);
    assert.equal(first.active.size, 0);
    assert.deepEqual(first.recent, []);
    assert.equal(first.previous, undefined);
    assert.notEqual(first.active, second.active);
    assert.notEqual(first.recent, second.recent);
  });
});
