import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieResult,
} from "@automovie/interface";

import { recoveryPrismOracle as prism } from "../test/recovery/recoveryPrismOracle";
import { reconstructRecovery } from "./reconstructRecovery";

describe("reconstructRecovery", (): void => {
  test("lofts the saved prism walls with the lateral area of its two squares", (): void => {
    const result: IAutoMovieRecoveryReconstruction = reconstructRecovery(prism.makeInput(false));
    assert.deepEqual(result.model.source.model.parts.map((part) => part.id), ["recovery.curve-loft"]);
    // A 12 mm perimeter swept 2 mm encloses 24 mm^2 = 24e-6 m^2 of wall.
    assert.ok(Math.abs(area(result) - 24e-6) <= 1e-15, String(area(result)));
    assert.deepEqual(result.unresolved, []);
    assert.ok(result.primitiveRanges.length > 0);
    for (const range of result.primitiveRanges) assert.deepEqual([range.beforeMm, range.afterMm, range.group], [0, 2, 0]);
  });

  test("admits the recovered walls and isolates their published mesh", (): void => {
    const { model }: IAutoMovieRecoveryReconstruction = reconstructRecovery(prism.makeInput(false));
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.add(model).success);
      const published: ReturnType<typeof compiler.model.compile> =
        compiler.model.compile(model.id);
      assert.ok(published.success);
      const geometry: IAutoMovieGeometry = model.source.model.parts[0]!.geometry;
      assert.equal(geometry.type, "mesh");
      const positions: number[] = [...geometry.mesh.positions];
      geometry.mesh.positions[0] += 1;
      const scene: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, IAutoMovieModel | null> = compiler.model.product(published.value, { type: "scene" });
      assert.ok(scene.success);
      const wall: IAutoMovieGeometry = scene.value.parts[0]!.geometry;
      assert.equal(wall.type, "mesh");
      assert.deepEqual(wall.mesh.positions, positions);
      wall.mesh.positions[0] += 1;
      const replay: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, IAutoMovieModel | null> = compiler.model.product(model.id, { type: "scene" });
      assert.ok(replay.success);
      const repeated: IAutoMovieGeometry = replay.value.parts[0]!.geometry;
      assert.equal(repeated.type, "mesh");
      assert.deepEqual(repeated.mesh.positions, positions);
    } finally {
      compiler.close();
    }
  });

  test("keeps an unsupported domain unresolved without adding its walls", (): void => {
    const result: IAutoMovieRecoveryReconstruction = reconstructRecovery(prism.makeInput(true));
    assert.ok(Math.abs(area(result) - 24e-6) <= 1e-15, String(area(result)));
    assert.ok(result.unresolved.some((record): boolean => record.reason === "General domain intentionally unsupported"));
  });

  test("prefixes each section report diagnostic with its station", (): void => {
    const input: prism.Input = prism.makeInput(false);
    const reports = input.reports.map((report, k: number) => (k === 1 ? { ...report, diagnostics: ["seam"] } : report));
    assert.ok(reconstructRecovery({ ...input, reports }).diagnostics.includes("2 mm: seam"));
  });

  test("lofts the walls and names the reports that do not belong to their sections", (): void => {
    const input: prism.Input = prism.makeInput(false);
    const misplaced = (reports: prism.Input["reports"], expected: string[]): void => {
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
    const loft: prism.Input["loft"] = { ...input.loft };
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
