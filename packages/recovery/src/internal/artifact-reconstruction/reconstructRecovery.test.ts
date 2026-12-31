import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRecoveryReconstruction } from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { reconstructRecovery } from "./reconstructRecovery";

describe("reconstructRecovery", (): void => {
  test("lofts the saved prism walls with the lateral area of its two squares", (): void => {
    const result: IAutoMovieRecoveryReconstruction = reconstructRecovery(recoveryPrismOracle.makeInput(false));
    assert.deepEqual(result.model.source.model.parts.map((part) => part.id), ["recovery.curve-loft"]);
    // A 12 mm perimeter swept 2 mm encloses 24 mm^2 = 24e-6 m^2 of wall.
    assert.ok(Math.abs(area(result) - 24e-6) <= 1e-15, String(area(result)));
    assert.deepEqual(result.unresolved, []);
    assert.ok(result.primitiveRanges.length > 0);
    for (const range of result.primitiveRanges) assert.deepEqual([range.beforeMm, range.afterMm, range.group], [0, 2, 0]);
  });

  test("keeps an unsupported domain unresolved without adding its walls", (): void => {
    const result: IAutoMovieRecoveryReconstruction = reconstructRecovery(recoveryPrismOracle.makeInput(true));
    assert.ok(Math.abs(area(result) - 24e-6) <= 1e-15, String(area(result)));
    assert.ok(result.unresolved.some((record): boolean => record.reason === "General domain intentionally unsupported"));
  });

  test("prefixes each section report diagnostic with its station", (): void => {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    const reports = input.reports.map((report, k: number) => (k === 1 ? { ...report, diagnostics: ["seam"] } : report));
    assert.ok(reconstructRecovery({ ...input, reports }).diagnostics.includes("2 mm: seam"));
  });

  test("lofts the walls and names the reports that do not belong to their sections", (): void => {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    const misplaced = (reports: recoveryPrismOracle.Input["reports"], expected: string[]): void => {
      const result: IAutoMovieRecoveryReconstruction = reconstructRecovery({ ...input, reports });
      assert.ok(Math.abs(area(result) - 24e-6) <= 1e-15, String(area(result)));
      assert.deepEqual(
        result.diagnostics.filter((message: string): boolean => message.includes("quality report")),
        expected,
      );
    };
    const [lower, upper] = ["0 mm", "2 mm"].map(
      (height: string): string => `${height}: the quality report at this place does not belong to this section`,
    );
    misplaced(input.reports.slice(1), [lower!, upper!]);
    misplaced(input.reports.map((report, k: number) => (k === 0 ? { ...report, coordinateMm: 1 } : report)), [lower!]);
    misplaced([...input.reports, { ...input.reports[1]!, coordinateMm: 3 }], ["3 mm: the quality report belongs to no section"]);
    // A saved bundle may lack the field that its type requires.
    const loft: recoveryPrismOracle.Input["loft"] = { ...input.loft };
    Reflect.deleteProperty(loft, "intervals");
    assert.throws(() => reconstructRecovery({ ...input, loft }), /explicit curve continuation/u);
  });

  /** The summed triangle area of every mesh part, in square metres. */
  function area(result: IAutoMovieRecoveryReconstruction): number {
    let sum: number = 0;
    for (const part of result.model.source.model.parts) {
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const p: ArrayLike<number> = mesh.positions;
      const indices: ArrayLike<number> = mesh.indices ?? [];
      for (let k: number = 0; k < indices.length; k += 3) {
        const [a, b, c] = [3 * indices[k], 3 * indices[k + 1], 3 * indices[k + 2]];
        const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
        const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
        sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
      }
    }
    return sum;
  }
});
