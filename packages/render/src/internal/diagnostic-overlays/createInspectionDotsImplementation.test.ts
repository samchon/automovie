import assert from "node:assert/strict";
import { test } from "vitest";
import { PointsMaterial, ShaderLib } from "three";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { createInspectionDotsImplementation } from "./createInspectionDotsImplementation";

test("keeps one colour and xyz per dot and sets the width to three strokes", () => {
  const positions = new Float32Array([2, 3, 4, -2, -3, -4]);
  const colors = new Float32Array([1, 0, 1, 0, 1, 1]);
  const dots = createInspectionDotsImplementation(positions, colors, { stroke: 4, xray: false });
  assert.ok(dots.material instanceof PointsMaterial);
  assert.deepEqual([
    dots.material.size, dots.material.sizeAttenuation, dots.material.vertexColors,
    dots.material.toneMapped, dots.material.fog, dots.matrixAutoUpdate, dots.frustumCulled,
  ], [12, false, true, false, false, false, false]);
  const point = dots.geometry.getAttribute("position");
  const color = dots.geometry.getAttribute("color");
  assert.equal(point.count, 2);
  assert.deepEqual([point.getX(1), point.getY(1), point.getZ(1)], [-2, -3, -4]);
  positions[4] = 8;
  colors[3] = 1;
  assert.equal(point.getY(1), 8);
  assert.deepEqual([color.getX(1), color.getY(1), color.getZ(1)], [1, 1, 1]);
  dots.geometry.dispose();
  dots.material.dispose();
});

test("reprojects depth-led dots and leaves the x-ray shader untouched", () => {
  // Half of a dot three strokes wide, in the scene at its depth.
  const lead = "mvPosition.xyz -= ( isOrthographic ? vec3( 0.0, 0.0, -1.0 ) : normalize( mvPosition.xyz ) ) * 4.500000 * ( 2.0 * ( isOrthographic ? 1.0 : max( 0.0, - mvPosition.z ) ) / ( projectionMatrix[ 1 ][ 1 ] * ( 2.0 * scale ) ) );";
  for (const xray of [false, true]) {
    const dots = createInspectionDotsImplementation(
      new Float32Array([1, 2, 3]), new Float32Array([0, 0, 1]), { stroke: 3, xray },
    );
    assert.ok(dots.material instanceof PointsMaterial);
    assert.deepEqual(
      [dots.material.depthTest, dots.material.depthWrite, dots.material.transparent, dots.renderOrder],
      xray ? [false, false, true, Number.MAX_SAFE_INTEGER] : [true, true, false, 0],
    );
    const { vertexShader } = compileMaterialShaderSource(dots.material, ShaderLib.points);
    if (xray) assert.equal(vertexShader, ShaderLib.points.vertexShader);
    else {
      const placed = vertexShader.indexOf("#include <project_vertex>");
      const shifted = vertexShader.indexOf(lead);
      const projected = vertexShader.indexOf("gl_Position = projectionMatrix * mvPosition;");
      assert.ok(placed >= 0 && shifted > placed && projected > shifted);
    }
    dots.geometry.dispose();
    dots.material.dispose();
  }
});

test("refuses either a partial xyz or unequal dot and colour buffers", () => {
  const style = { stroke: 3, xray: false };
  for (const [positions, colors] of [[2, 2], [6, 3]] as const)
    assert.throws(
      () => createInspectionDotsImplementation(new Float32Array(positions), new Float32Array(colors), style),
      /one xyz vertex and one rgb colour per point/,
    );
});
