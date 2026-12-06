import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { buildFilmMediumUniforms } from "./buildFilmMediumUniforms";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IMediumLight } from "./IMediumLight";

const medium: IAutoMovieMedium = { scattering: 0.25, absorption: 0.5, anisotropy: 0.3 };

function linear(): THREE.WebGLRenderTarget {
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 2);
  target.depthTexture = new THREE.DepthTexture(4, 2);
  return target;
}

function light(shadow: boolean): IMediumLight {
  return {
    kind: "spot",
    color: new THREE.Vector3(1, 2, 3),
    position: new THREE.Vector3(4, 5, 6),
    direction: new THREE.Vector3(0, -1, 0),
    range: 12,
    cone: 0.5,
    across: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 0, 1),
    shadow: shadow
      ? { kind: "pcf", map: new THREE.Texture(), matrix: new THREE.Matrix4().makeScale(2, 2, 2), bias: -0.001, near: 0.5, far: 30 }
      : null,
  };
}

describe("buildFilmMediumUniforms", (): void => {
  test("reads the linear target, a copy of the camera's matrices, its eye and the medium's coefficients", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    camera.position.set(1, 2, 3);
    camera.updateMatrixWorld();
    const target: THREE.WebGLRenderTarget = linear();
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms({ camera, linear: target, index: 0 }, medium, []);
    assert.equal(uniforms.tColor!.value, target.texture);
    assert.equal(uniforms.tDepth!.value, target.depthTexture);
    assert.ok(uniforms.uProjectionInverse!.value.equals(camera.projectionMatrixInverse));
    assert.notEqual(uniforms.uProjectionInverse!.value, camera.projectionMatrixInverse);
    assert.ok(uniforms.uCameraWorld!.value.equals(camera.matrixWorld));
    assert.notEqual(uniforms.uCameraWorld!.value, camera.matrixWorld);
    assert.deepEqual(uniforms.uEye!.value.toArray(), [1, 2, 3]);
    assert.equal(uniforms.uOrthographic!.value, 0);
    assert.equal(uniforms.uScattering!.value, 0.25);
    assert.equal(uniforms.uExtinction!.value, 0.75);
    assert.equal(uniforms.uAnisotropy!.value, 0.3);
    assert.equal(uniforms.uShift!.value, 0);
    assert.equal(uniforms.uMatte!.value, 0);
    assert.equal(Object.keys(uniforms).length, 11);
  });

  test("flags an orthographic camera, shifts the dither by the golden step per sample and mattes only coverage", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    const at = (index: number, alpha?: "coverage" | "opaque"): Record<string, THREE.IUniform> =>
      buildFilmMediumUniforms({ camera, linear: linear(), index, ...(alpha === undefined ? {} : { alpha }) }, medium, []);
    assert.equal(at(0).uOrthographic!.value, 1);
    assert.equal(at(3).uShift!.value, (3 * FILM_MEDIUM_DITHER_STEP) % 1);
    assert.ok(at(3).uShift!.value >= 0 && at(3).uShift!.value < 1);
    assert.equal(at(0, "coverage").uMatte!.value, 1);
    assert.equal(at(0, "opaque").uMatte!.value, 0);
  });

  test("binds every light by index, and a shadow's map, matrix, bias and near-far only when it casts one", (): void => {
    const [lit, shadowed]: IMediumLight[] = [light(false), light(true)];
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms(
      { camera: new THREE.PerspectiveCamera(), linear: linear(), index: 0 },
      medium,
      [lit!, shadowed!],
    );
    for (const [i, source] of [lit!, shadowed!].entries()) {
      assert.equal(uniforms[`uColor${i}`]!.value, source.color);
      assert.equal(uniforms[`uPosition${i}`]!.value, source.position);
      assert.equal(uniforms[`uDirection${i}`]!.value, source.direction);
      assert.equal(uniforms[`uRange${i}`]!.value, 12);
      assert.equal(uniforms[`uCone${i}`]!.value, 0.5);
      assert.equal(uniforms[`uAcross${i}`]!.value, source.across);
      assert.equal(uniforms[`uUp${i}`]!.value, source.up);
    }
    for (const name of ["uShadow0", "uShadowMatrix0", "uBias0", "uNearFar0"]) assert.equal(name in uniforms, false);
    assert.equal(uniforms.uShadow1!.value, shadowed!.shadow!.map);
    assert.equal(uniforms.uShadowMatrix1!.value, shadowed!.shadow!.matrix);
    assert.equal(uniforms.uBias1!.value, -0.001);
    assert.deepEqual(uniforms.uNearFar1!.value.toArray(), [0.5, 30]);
  });
});
