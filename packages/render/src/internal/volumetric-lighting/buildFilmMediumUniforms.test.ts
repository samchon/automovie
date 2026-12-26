import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMedium } from "@automovie/interface";
import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";
import * as THREE from "three";

import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { buildFilmMediumUniforms } from "./buildFilmMediumUniforms";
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
    kind: LIGHT_KINDS[shadow === "point" ? "point" : "spot"],
    values: { uColor: new THREE.Vector3(1, 2, 3), uRange: 12 },
    shadow:
      shadow === null
        ? null
        : { kind: shadow, map: new THREE.Texture(), position: new THREE.Vector3(3, 2, 1), views: [{ matrix: new THREE.Matrix4().makeScale(2, 2, 2), tile: new THREE.Vector4(0, 0, 0.5, 1) }], bias: -0.001, near: 0.5, far: 30 },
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
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms({ camera, linear: target, index: 0 }, [medium], []);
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
      ["uOrthographic", "uScattering", "uExtinction", "uAnisotropy", "uPlaced", "uShift", "uMatte"].map((name: string): unknown => bound(uniforms, name)),
      [0, [0.25], [0.75], [0.3], [0], 0, 0],
    );
  });

  test("takes the surface of each placed medium to the unit sphere", (): void => {
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms(
      { camera: new THREE.PerspectiveCamera(), linear: linear(), index: 0 },
      [medium, {
        ...medium,
        // A quarter turn about Y takes the first axis to -Z.
        within: { center: { x: 5, y: 1, z: 0 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, radii: { x: 4, y: 2, z: 1 } },
      }],
      [],
    );
    assert.deepEqual(bound(uniforms, "uPlaced"), [0, 1]);
    const matrices: unknown = bound(uniforms, "uToPlace");
    assert.ok(Array.isArray(matrices) && matrices[1] instanceof THREE.Matrix4);
    for (const [point, unit] of [[[5, 1, -4], [1, 0, 0]], [[5, 3, 0], [0, 1, 0]], [[6, 1, 0], [0, 0, 1]]] as const)
      assert.ok(new THREE.Vector3(...point).applyMatrix4(matrices[1]).distanceTo(new THREE.Vector3(...unit)) < 1e-12);
  });

  test("flags an orthographic camera, shifts the dither by the golden step per sample and mattes only coverage, not a transparent or opaque picture", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    const at = (name: string, index: number, alpha?: AutoMovieRenderFilmAlpha): unknown =>
      bound(buildFilmMediumUniforms({ camera, linear: linear(), index, ...(alpha === undefined ? {} : { alpha }) }, [medium], []), name);
    assert.equal(at("uOrthographic", 0), 1);
    const shift: unknown = at("uShift", 3);
    // The third golden-ratio rotation has crossed one full turn.
    // Allow two machine epsilons for the square root and multiplication.
    assert.ok(Math.abs(Number(shift) - 0.8541019662496845) <= 2 * Number.EPSILON);
    assert.deepEqual([at("uMatte", 0, "coverage"), at("uMatte", 0, "transparent")], [1, 0]);
  });

  test("lets the samples of a picture share the steps of a shadowed light", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const steps = (count?: number): unknown =>
      bound(buildFilmMediumUniforms({ camera, linear: linear(), index: 0, ...(count === undefined ? {} : { count }) }, [medium], []), "uSteps");
    // 256 for the picture, never more than one alone takes and never less than 8.
    assert.deepEqual([undefined, 2, 4, 6, 16, 64].map(steps), [64, 64, 64, 43, 16, 8]);
  });

  test("binds every light by index, and a shadow only when it casts one, with what its kind reads", (): void => {
    const lights: IMediumLight[] = [light(null), light("pcf"), light("point")];
    const uniforms: Record<string, THREE.IUniform> = buildFilmMediumUniforms(
      { camera: new THREE.PerspectiveCamera(), linear: linear(), index: 0 },
      [medium],
      lights,
    );
    for (const [i, source] of lights.entries())
      assert.deepEqual(
        [bound(uniforms, `uColor${i}`), bound(uniforms, `uRange${i}`)],
        [source.values.uColor, 12],
      );
    const shadows: string[] = Object.keys(uniforms)
      .filter((name: string): boolean => /^u(Shadow|ShadowMatrix|ShadowTile|ShadowFrom|Bias|NearFar)\d$/u.test(name))
      .sort();
    // A flat shadow reads its projection; a cube shadow, its place and depth range.
    assert.deepEqual(shadows, ["uBias1", "uBias2", "uNearFar2", "uShadow1", "uShadow2", "uShadowFrom2", "uShadowMatrix1", "uShadowTile1"]);
    assert.equal(bound(uniforms, "uShadow1"), lights[1]?.shadow?.map);
    const view: IMediumLightShadow.IView | undefined = lights[1]?.shadow?.views[0];
    assert.deepEqual([bound(uniforms, "uShadowMatrix1"), bound(uniforms, "uShadowTile1")], [[view?.matrix], [view?.tile]]);
    assert.equal(bound(uniforms, "uBias1"), -0.001);
    const range: unknown = bound(uniforms, "uNearFar2");
    assert.ok(range instanceof THREE.Vector2);
    assert.deepEqual(range.toArray(), [0.5, 30]);
    assert.equal(bound(uniforms, "uShadowFrom2"), lights[2]?.shadow?.position);
  });
});
