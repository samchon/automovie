import assert from "node:assert/strict";
import { test } from "vitest";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { createInspectionStrokes } from "./createInspectionStrokes";

test("binds two vertices and colours per segment in pixel-width strokes", () => {
  const positions = new Float32Array([2, 0, 0, 4, 0, 0]);
  const colors = new Float32Array([1, 0, 0, 0, 1, 0]);
  const line = createInspectionStrokes(positions, colors, { stroke: 5, xray: false });
  assert.equal(line.material.linewidth, 5);
  assert.equal(line.material.worldUnits, false);
  assert.equal(line.material.vertexColors, true);
  assert.equal(line.material.toneMapped, false);
  assert.equal(line.frustumCulled, false);
  assert.equal(line.matrixAutoUpdate, false);
  const end = line.geometry.getAttribute("instanceEnd");
  const color = line.geometry.getAttribute("instanceColorEnd");
  assert.equal(end.count, 1);
  assert.deepEqual([color.getX(0), color.getY(0), color.getZ(0)], [0, 1, 0]);
  positions[3] = 8;
  colors[4] = 0;
  colors[5] = 1;
  assert.equal(end.getX(0), 8);
  assert.deepEqual([color.getX(0), color.getY(0), color.getZ(0)], [0, 0, 1]);
  line.geometry.dispose();
  line.material.dispose();
});

test("leads depth-tested line endpoints by half their width and gives x-ray strokes last order", () => {
  for (const xray of [false, true]) {
    const line = createInspectionStrokes(
      new Float32Array([0, 0, 0, 1, 0, 0]),
      new Float32Array([1, 1, 1, 1, 1, 1]),
      { stroke: 3, xray },
    );
    assert.deepEqual(
      [line.material.depthTest, line.material.depthWrite, line.material.transparent, line.renderOrder],
      xray ? [false, false, true, Number.MAX_SAFE_INTEGER] : [true, true, false, 0],
    );
    const { vertexShader } = compileMaterialShaderSource(line.material, line.material);
    const leadStart = "start.xyz -= ( isOrthographic ? vec3( 0.0, 0.0, -1.0 ) : normalize( start.xyz ) ) * 1.500000 * ( 2.0 *";
    const leadEnd = "end.xyz -= ( isOrthographic ? vec3( 0.0, 0.0, -1.0 ) : normalize( end.xyz ) ) * 1.500000 * ( 2.0 *";
    if (xray) {
      assert.equal(vertexShader.includes(leadStart), false);
      assert.equal(vertexShader.includes(leadEnd), false);
    } else {
      const placed = vertexShader.indexOf("vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );");
      const start = vertexShader.indexOf(leadStart);
      assert.ok(placed >= 0 && start > placed && vertexShader.indexOf(leadEnd) > start);
      assert.ok(vertexShader.indexOf("gl_Position.z -=") > vertexShader.indexOf("gl_Position = clip;"));
    }
    line.geometry.dispose();
    line.material.dispose();
  }
});

test("refuses either a half-segment or unequal vertex and colour buffers", () => {
  const style = { stroke: 3, xray: false };
  for (const [positions, colors] of [[3, 3], [6, 3]] as const)
    assert.throws(
      () => createInspectionStrokes(new Float32Array(positions), new Float32Array(colors), style),
      /two xyz vertices and two rgb colours per segment/,
    );
});
