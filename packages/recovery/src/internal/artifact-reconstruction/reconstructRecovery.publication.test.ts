import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGeometry,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryReconstruction } from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { reconstructRecovery } from "./reconstructRecovery";

test("admits the recovered walls and isolates their published mesh", (): void => {
  const { model }: IAutoMovieRecoveryReconstruction = reconstructRecovery(recoveryPrismOracle.makeInput(false));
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
    // A reader holds the kept drawing itself, which nobody can write into.
    const { positions: drawn } = wall.mesh;
    assert.throws((): void => {
      drawn[0] += 1;
    }, TypeError);
    const replay: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, IAutoMovieModel | null> = compiler.model.product(model.id, { type: "scene" });
    assert.ok(replay.success);
    const repeated: IAutoMovieGeometry = replay.value.parts[0]!.geometry;
    assert.equal(repeated.type, "mesh");
    assert.deepEqual(repeated.mesh.positions, positions);
  } finally {
    compiler.close();
  }
});
