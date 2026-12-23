import { AutoMovieGeometryProceduralPattern } from "@automovie/geometry";
import type { IAutoMovieProceduralPattern } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { proceduralPatternGlsl } from "./proceduralPatternGlsl";

const x: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 2, y: 0, z: 0 } };

describe("proceduralPatternGlsl", (): void => {
  test("writes equal nodes once and every number as a uniform", (): void => {
    const { source, values } = proceduralPatternGlsl({ type: "product", of: [x, { ...x }, { type: "constant", value: 7 }] });
    assert.deepEqual(values, [2, 0, 0, 7]);
    assert.equal(source.split("dot( vec3(").length, 2);
    assert.ok(source.includes("uniform float uProceduralValues[ 4 ];"));
    assert.ok(source.includes("= node0 * node0 * node1;"));
  });

  test("gives one source to patterns that differ in their numbers only", (): void => {
    const rings = (amplitude: number): string =>
      proceduralPatternGlsl(
        AutoMovieGeometryProceduralPattern.rings({
          axis: { x: 0, y: 1, z: 0 },
          amplitude,
          wander: 4,
          layer: 1,
          octaves: 4,
          lacunarity: 2,
          gain: 0.5,
        }),
      ).source;
    assert.equal(rings(0.3), rings(0.1));
  });

  test("declares no uniform array for a pattern without numbers", (): void => {
    const { source, values } = proceduralPatternGlsl({ type: "sum", of: [] });
    assert.deepEqual(values, []);
    assert.ok(!source.includes("uProceduralValues"));
  });
});
