import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLight, IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { buildFilmMediumUniforms } from "./buildFilmMediumUniforms";
import { buildMediumShader } from "./buildMediumShader";
import type { IMediumLight } from "./IMediumLight";
import type { IMediumLightShadow } from "./IMediumLightShadow";

const medium: IAutoMovieMedium = { scattering: 0.1, absorption: 0.2, anisotropy: 0 };

function light(type: IAutoMovieLight["type"], shadow: IMediumLightShadow["kind"] | null = null): IMediumLight {
  const kind: ILightKind = LIGHT_KINDS[type];
  return {
    kind,
    values: { uColor: new THREE.Vector3(1, 1, 1), ...kind.medium.values(kind.create()) },
    shadow:
      shadow === null
        ? null
        : { kind: shadow, map: new THREE.Texture(), position: new THREE.Vector3(), views: shadow === "point" || shadow === "cube" ? [] : [{ matrix: new THREE.Matrix4(), tile: new THREE.Vector4(0, 0, 1, 1) }], bias: 0, near: 0.1, far: 10 },
  };
}

function declared(shader: string): Map<string, string> {
  const names: Map<string, string> = new Map();
  for (const [, type = "", name = ""] of shader.matchAll(/^uniform (?:highp )?(\w+) (\w+)(?:\[\d+\])?;$/gmu)) names.set(name, type);
  return names;
}

function bound(lights: readonly IMediumLight[], media: number = 1): string[] {
  const linear: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
  linear.depthTexture = new THREE.DepthTexture(2, 2);
  return Object.keys(
    buildFilmMediumUniforms({ camera: new THREE.PerspectiveCamera(), linear, index: 0 }, Array.from({ length: media }, (): IAutoMovieMedium => medium), lights),
  ).sort();
}

describe("buildMediumShader", (): void => {
  test("declares exactly the uniforms one march draw binds, for every light and shadow kind", (): void => {
    const lights: IMediumLight[] = [
      light("directional", "pcf"),
      light("spot", "vsm"),
      light("spot", "basic"),
      light("point", "point"),
      light("point", "cube"),
      light("point", null),
      light("area", null),
    ];
    const shader: string = buildMediumShader(lights, 2);
    assert.deepEqual([...declared(shader).keys()].sort(), bound(lights, 2));
    assert.deepEqual([...declared(buildMediumShader([], 1)).keys()].sort(), bound([]));
  });

  test("samples each shadow through the sampler its kind compares with", (): void => {
    const shader: string = buildMediumShader([
      light("directional", "pcf"),
      light("spot", "vsm"),
      light("spot", "basic"),
      light("point", "point"),
      light("point", "cube"),
    ], 1);
    const types: Map<string, string> = declared(shader);
    assert.equal(types.get("uShadow0"), "sampler2DShadow");
    assert.equal(types.get("uShadow1"), "sampler2D");
    assert.equal(types.get("uShadow2"), "sampler2D");
    assert.equal(types.get("uShadow3"), "samplerCubeShadow");
    assert.equal(types.get("uShadow4"), "samplerCube");
    assert.match(shader, /float shadow0\(vec3 x\)/u);
    assert.match(shader, /float shadow3\(vec3 x\)/u);
  });

  test("unrolls one term per light, with a cone test only for a spot and a shadow call only for a shadowed light", (): void => {
    const shader: string = buildMediumShader([light("spot", null), light("point", "point"), light("directional", null)], 3);
    const terms: string[] = shader.split(/^vec3 scatter\d\(/mu).slice(1);
    assert.equal(terms.length, 3);
    assert.equal(shader.match(/inscatter \+= scatter\d\(/gu)?.length, 3);
    const [spot = "", point = "", sun = ""] = terms;
    assert.match(spot, /uCone0/u);
    assert.doesNotMatch(point, /uCone1/u);
    assert.equal(shader.split("float window(").length, 2);
    assert.doesNotMatch(shader, /float panel\(/u);
    assert.doesNotMatch(spot, /shadow\d\(/u);
    assert.match(point, /shadow1\(x\)/u);
    assert.match(sun, /vec3 toward = -uDirection2;/u);
    // A shadow's edge can hide between few samples, and so can a pattern's between seven.
    assert.match(point, /n < uSteps;/u);
    assert.match(spot, /int level = uDecay0 >= 4\.0 \? 1 : 0;/u);
    assert.match(sun, /int level = 0;/u);
  });

  test("never indexes a sampler array, which GLSL ES 3.00 allows only with constant expressions", (): void => {
    const shader: string = buildMediumShader([light("spot", "pcf"), light("spot", "pcf")], 2);
    assert.doesNotMatch(shader, /uniform sampler\w* \w+\[/u);
    assert.deepEqual(
      [...declared(shader)].filter(([, type]: [string, string]): boolean => type.startsWith("sampler")).map(([name]: [string, string]): string => name),
      ["tColor", "tDepth", "uShadow0", "uShadow1", "uLightMaps"],
    );
  });
});
