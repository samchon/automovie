import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";
import { disposeInspectorDiagnosticLog } from "./disposeInspectorDiagnosticLog";
import { observeInspectorDiagnostics } from "./observeInspectorDiagnostics";

describe("disposeInspectorDiagnosticLog", (): void => {
  const finding: IAutoMovieInspectionDiagnostics.IFinding = {
    check: "contact",
    key: "hand",
    code: "penetration",
    paths: ["hero/hand"],
    category: "error",
    confidence: "confirmed",
    message: "The hand enters the table.",
    witness: { rank: 1 },
  };

  function packet(outputFrame: number): IAutoMovieInspectionDiagnostics {
    return {
      scope: "film",
      time: { filmTime: outputFrame / 30, outputFrame },
      findings: [finding],
      coverage: [{ check: "contact", key: "hand", required: true, success: true }],
    };
  }

  test("reports the open span and releases every retained sample", (): void => {
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [];
    const log: IInspectorDiagnosticLog = createInspectorDiagnosticLog({
      diagnosticIncident: (entry) => incidents.push(entry),
    });
    const still = { playing: false, jump: 0 };
    observeInspectorDiagnostics(log, packet(30), still);
    observeInspectorDiagnostics(log, packet(31), still);
    disposeInspectorDiagnosticLog(log);
    assert.deepEqual(
      incidents.map((incident) => incident.kind),
      ["first", "episode"],
    );
    assert.equal(log.active.size, 0);
    assert.equal(log.recent.length, 0);
    assert.equal(log.previous, undefined);
    disposeInspectorDiagnosticLog(log);
    assert.equal(incidents.length, 2);
  });
});
