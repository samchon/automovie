import assert from "node:assert/strict";
import { ShaderLib } from "three";
import { test } from "vitest";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IInspectionCubeFills } from "./IInspectionCubeFills";
import { createInspectionCubeFills } from "./createInspectionCubeFills";
import { createInspectionStrokes } from "./createInspectionStrokes";
import { sizeInspectionCubes } from "./sizeInspectionCubes";

test("opens each cube's edges to the same pixels as its fill", (): void => {
  const strokes = createInspectionStrokes(
    new Float32Array(2 * 12 * 6),
    new Float32Array(2 * 12 * 6),
    { stroke: 2, xray: true },
  );
  sizeInspectionCubes(strokes, 2, 2);
  const start = strokes.geometry.getAttribute("instanceCornerStart");
  const end = strokes.geometry.getAttribute("instanceCornerEnd");
  assert.equal(start.count, 24);
  assert.deepEqual([start.getX(12), start.getY(12), start.getZ(12)], [-1, -1, -1]);
  assert.deepEqual([end.getX(12), end.getY(12), end.getZ(12)], [1, -1, -1]);
  const outline: string = compileMaterialShaderSource(
    strokes.material,
    strokes.material,
  ).vertexShader;
  assert.match(outline, /automovieHalfSide = 10\.000000 \* /u);

  const fills: IInspectionCubeFills = createInspectionCubeFills(1, 2);
  const shader = compileMaterialShaderSource(fills.mesh.material, ShaderLib.basic);
  assert.match(shader.vertexShader, /transformed \*= 10\.000000 \* /u);
  assert.equal(shader.uniforms.uInspectionHeight, fills.height);
  fills.mesh.geometry.dispose();
  fills.mesh.material.dispose();
  fills.mesh.dispose();
  strokes.geometry.dispose();
  strokes.material.dispose();
});
