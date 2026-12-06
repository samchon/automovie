import type { IAutoMovieMedium } from "@automovie/interface";
import type { AutoMovieRenderFilmAlpha } from "../../scene/AutoMovieRenderFilmAlpha";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildFilmMediumUniforms } from "./buildFilmMediumUniforms";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IMediumLight } from "./IMediumLight";
import type { IMediumLightShadow } from "./IMediumLightShadow";

const medium: IAutoMovieMedium = { scattering: 0.25, absorption: 0.5, anisotropy: 0.3 };

function linear(): THREE.WebGLRenderTarget {
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 2);
  target.depthTexture = new THREE.DepthTexture(4, 2);
  return target;
}

function light(shadow: IMediumLightShadow["kind"] | null): IMediumLight {
  return {
    kind: shadow === "point" ? "point" : "spot",
    color: new THREE.Vector3(1, 2, 3),
    position: new THREE.Vector3(4, 5, 6),
    direction: new THREE.Vector3(0, -1, 0),
    range: 12,
    cone: 0.5,
    across: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 0, 1),
    shadow:
      shadow === null
        ? null
        : { kind: shadow, map: new THREE.Texture(), matrix: new THREE.Matrix4().makeScale(2, 2, 2), bias: -0.001, near: 0.5, far: 30 },
  };
}

/** The value a uniform binds, or undefined when it is not bound. */
function bound(uniforms: Record<string, THREE.IUniform>, name: string): unknown {
  return uniforms[name]?.value;
}

describe("buildFilmMediumUniforms", (): void => {
  test("reads the linear target, a copy of the camera's matrices, its eye and the medium's coefficients", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    camera.position.set(1, 2, 3);
    camera.updateMatrixWorld();
    const target: THREE.WebGLRenderTarget = linear();
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms({ camera, linear: target, index: 0 }, medium, []);
    assert.equal(bound(uniforms, "tColor"), target.texture);
    assert.equal(bound(uniforms, "tDepth"), target.depthTexture);
    for (const [name, source] of [
      ["uProjectionInverse", camera.projectionMatrixInverse],
      ["uCameraWorld", camera.matrixWorld],
    ] satisfies [string, THREE.Matrix4][]) {
      const copy: unknown = bound(uniforms, name);
      assert.ok(copy instanceof THREE.Matrix4 && copy.equals(source) && copy !== source, name);
    }
    const eye: unknown = bound(uniforms, "uEye");
    assert.ok(eye instanceof THREE.Vector3);
    assert.deepEqual(eye.toArray(), [1, 2, 3]);
    assert.deepEqual(
      ["uOrthographic", "uScattering", "uExtinction", "uAnisotropy", "uShift", "uMatte"].map((name: string): unknown => bound(uniforms, name)),
      [0, 0.25, 0.75, 0.3, 0, 0],
    );
    assert.equal(Object.keys(uniforms).length, 11);
  });

  test("flags an orthographic camera, shifts the dither by the golden step per sample and mattes only coverage, not a transparent or opaque picture", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    const at = (name: string, index: number, alpha?: AutoMovieRenderFilmAlpha): unknown =>
      bound(buildFilmMediumUniforms({ camera, linear: linear(), index, ...(alpha === undefined ? {} : { alpha }) }, medium, []), name);
    assert.equal(at("uOrthographic", 0), 1);
    const shift: unknown = at("uShift", 3);
    assert.equal(shift, (3 * FILM_MEDIUM_DITHER_STEP) % 1);
    assert.ok(typeof shift === "number" && shift >= 0 && shift < 1);
    assert.deepEqual([at("uMatte", 0, "coverage"), at("uMatte", 0, "transparent")], [1, 0]);
  });

  test("binds every light by index, and a shadow only when it casts one, with what its kind reads", (): void => {
    const lights: IMediumLight[] = [light(null), light("pcf"), light("point")];
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms(
      { camera: new THREE.PerspectiveCamera(), linear: linear(), index: 0 },
      medium,
      lights,
    );
    for (const [i, source] of lights.entries())
      assert.deepEqual(
        ["uColor", "uPosition", "uDirection", "uRange", "uCone", "uAcross", "uUp"].map((name: string): unknown => bound(uniforms, `${name}${i}`)),
        [source.color, source.position, source.direction, 12, 0.5, source.across, source.up],
      );
    const shadows: string[] = Object.keys(uniforms)
      .filter((name: string): boolean => /^u(Shadow|ShadowMatrix|Bias|NearFar)\d$/u.test(name))
      .sort();
    // A flat shadow reads its projection; a cube shadow, its depth range.
    assert.deepEqual(shadows, ["uBias1", "uBias2", "uNearFar2", "uShadow1", "uShadow2", "uShadowMatrix1"]);
    assert.equal(bound(uniforms, "uShadow1"), lights[1]?.shadow?.map);
    assert.equal(bound(uniforms, "uShadowMatrix1"), lights[1]?.shadow?.matrix);
    assert.equal(bound(uniforms, "uBias1"), -0.001);
    const range: unknown = bound(uniforms, "uNearFar2");
    assert.ok(range instanceof THREE.Vector2);
    assert.deepEqual(range.toArray(), [0.5, 30]);
  });
});
