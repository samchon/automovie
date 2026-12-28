import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { createTupleMap } from "../inspection-identity/createTupleMap";
import type { IMutableCoverage } from "./IMutableCoverage";
import { appendCoverage } from "./appendCoverage";

const checked: IAutoMovieInspectionDiagnostics.ICoverage = { check: "collision", key: "a|b", required: true, success: true };

function packet(filmTime: number, coverage: IAutoMovieInspectionDiagnostics.ICoverage[]): IAutoMovieInspectionDiagnostics {
  return { scope: "film", time: { filmTime }, findings: [], coverage };
}

test("opens a range for each coverage row of a first sample", () => {
  const output: IMutableCoverage[] = [];
  const open: Map<string, IMutableCoverage> = appendCoverage(packet(0, [checked]), undefined, output);
  assert.deepEqual(output, [
    { scope: "film", first: { filmTime: 0 }, last: { filmTime: 0 }, samples: 1, sampledShotClock: true, coverage: checked },
  ]);
  assert.equal(open.size, 1);
});

test("extends an adjacent range with the same coverage and opens one when it changes", () => {
  const output: IMutableCoverage[] = [];
  const first: IAutoMovieInspectionDiagnostics = packet(0, [checked]);
  const open: Map<string, IMutableCoverage> = appendCoverage(first, undefined, output);
  const extended: Map<string, IMutableCoverage> = appendCoverage(
    packet(1, [checked]),
    { packet: first, shotClock: { filmTime: 0 }, episodes: createTupleMap(), found: [], coverage: open },
    output,
  );
  assert.equal(output.length, 1);
  assert.deepEqual([output[0]!.last, output[0]!.samples], [{ filmTime: 1 }, 2]);
  const deferred: IAutoMovieInspectionDiagnostics.ICoverage = { ...checked, success: false, type: "deferred", reason: "budget" };
  appendCoverage(packet(2, [deferred]), { packet: first, shotClock: { filmTime: 1 }, episodes: createTupleMap(), found: [], coverage: extended }, output);
  assert.equal(output.length, 2);
  assert.deepEqual([output[1]!.first, output[1]!.coverage], [{ filmTime: 2 }, deferred]);
});

test("refuses a sample with two rows for one obligation", () => {
  assert.throws(() => appendCoverage(packet(0, [checked, { ...checked, required: false }]), undefined, []), {
    message: "Inspection sample has duplicate coverage for one obligation.",
  });
});
