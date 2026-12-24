import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialOverlayShape } from "../../scene/inspection/IAutoMovieRenderMaterialOverlayShape";
import { detailNormalFragment } from "./detailNormalFragment";
import { materialOverlayFragment } from "./materialOverlayFragment";
import { reliefWeightFragment } from "./reliefWeightFragment";
import { slopeVarianceFragment } from "./slopeVarianceFragment";

/** What the program does is compared with a picture in `checkSlopeVariance`. */
describe("slopeVarianceFragment", (): void => {
  const native: string = THREE.ShaderLib.physical.fragmentShader;

  /** The places of some lines in a program, each found once. */
  function order(program: string, lines: readonly string[]): void {
    const places: number[] = lines.map((line): number => {
      assert.equal(program.split(line).length, 2, line);
      return program.indexOf(line);
    });
    assert.deepEqual(places, [...places].sort((a: number, b: number): number => a - b));
  }

  test("counts every relief before the roughness takes the variance", (): void => {
    const shapes: readonly IAutoMovieRenderMaterialOverlayShape[] = [
      { blend: "multiply", roughness: true, normal: true },
      { blend: "replace", roughness: false, normal: true },
    ];
    const program: string = reliefWeightFragment(slopeVarianceFragment(
      materialOverlayFragment(detailNormalFragment(native), shapes),
    ));
    order(program, [
      "float slopeVariance = ",
      "mapN.xy *= normalScale;",
      "slopeVariance *= 0.5 * dot( normalScale, normalScale );",
      "slopeVariance += slopeVarianceOf( detailN,",
      "slopeVariance += slopeVarianceOf( overlayN0,",
      "slopeVariance = mix( slopeVariance, slopeVarianceOf( overlayN1,",
      "roughnessFactor = pow(",
      "normal = normalize( tbn * mapN );",
    ]);
    order(program, ["mapN.xy *= normalScale;", "slopeVariance *= vReliefWeight * vReliefWeight;", "roughnessFactor = pow("]);
  });

  test("defines its switch before the first use", (): void => {
    const program: string = slopeVarianceFragment(detailNormalFragment(native));
    assert.ok(program.indexOf("#define USE_SLOPE_VARIANCE") < program.indexOf("#ifdef USE_SLOPE_VARIANCE"));
  });
});
