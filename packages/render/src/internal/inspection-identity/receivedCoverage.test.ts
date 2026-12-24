import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import { receivedCoverage } from "./receivedCoverage";

function rule(observedContact: IAutoMovieRenderObservePlacedSceneCheck["observedContact"]): IAutoMovieRenderObservePlacedSceneCheck {
  return {
    key: "cup",
    required: true,
    paths: ["cup"],
    input: { kind: "track", path: "cup" },
    ...(observedContact === undefined ? {} : { observedContact }),
  };
}

test("covers a contact observed at the inspected second as an optional received-contact check", () => {
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage | undefined = receivedCoverage(
    rule({ success: true, type: "measured", seconds: 2, separation: 0, impulse: null }),
    "grip",
    { filmTime: 2 },
  );
  assert.deepEqual(coverage, { check: "received-contact", key: "grip:cup", required: false, paths: ["cup"], success: true });
});

test("reports a contact the host could not observe as unsupported", () => {
  assert.deepEqual(
    receivedCoverage(rule({ success: false, seconds: 2, reason: "no physics" }), "grip", { filmTime: 2 }),
    { check: "received-contact", key: "grip:cup", required: false, paths: ["cup"], success: false, type: "unsupported", code: "contact-unobservable", reason: "no physics" },
  );
});

test("covers nothing without a contact or at another second", () => {
  assert.equal(receivedCoverage(rule(undefined), "grip", { filmTime: 2 }), undefined);
  assert.equal(receivedCoverage(rule({ success: true, type: "absent", seconds: 1 }), "grip", { filmTime: 2 }), undefined);
  assert.equal(receivedCoverage(rule({ success: true, type: "absent", seconds: 1 }), "grip", undefined), undefined);
});
