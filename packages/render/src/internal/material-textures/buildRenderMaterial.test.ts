import { AutoMovieGeometryModelValidationOperations, AutoMovieGeometryMaterial, AutoMovieGeometryProceduralPattern } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, ulps } from "@automovie/config";

import type {
  AutoMovieTextureBinding,
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieProceduralPattern,
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderMaterial, type IAutoMovieRenderMaterialShaderSource } from "../../index";
import { hasViolation } from "../test/archetypes/hasViolation";
import { createModel } from "../test/engine/createModel";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { buildRenderMaterial } from "./buildRenderMaterial";
import { materialTextureBindings } from "./materialTextureBindings";

describe("buildRenderMaterial", (): void => {
  const material: IAutoMovieMaterial = {
    id: "laminate",
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: "albedo.png",
    normalTexture: "relief.png",
    emissiveTexture: { asset: "glow.png", texCoord: 0, colorSpace: "srgb" },
  };

  test("draws a decal over the face it lies flush on and leaves other surfaces unbiased", (): void => {
    const flat: IAutoMovieMaterial = { ...material, baseColorTexture: null, normalTexture: null, emissiveTexture: null };
    const mark: THREE.MeshPhysicalMaterial = buildRenderMaterial({ ...flat, decal: true });
    assert.equal(mark.polygonOffset, true);
    assert.equal(mark.polygonOffsetFactor, -4);
    assert.equal(mark.depthWrite, true);
    const plain: THREE.MeshPhysicalMaterial = buildRenderMaterial(flat);
    assert.equal(plain.polygonOffset, false);
    mark.dispose();
    plain.dispose();
  });

  test("resolves each shorthand texture in its slot's color space and passes explicit references through", (): void => {
    const requests: Map<string, IAutoMovieTextureReference> = new Map();
    const rendered: THREE.MeshPhysicalMaterial = buildRenderMaterial(
      material,
      (reference: IAutoMovieTextureReference): THREE.Texture => {
        requests.set(reference.asset, reference);
        return new THREE.Texture();
      },
    );
    try {
      assert.deepEqual(requests.get("albedo.png"), {
        asset: "albedo.png",
        texCoord: 0,
        colorSpace: "srgb",
      });
      assert.deepEqual(requests.get("relief.png"), {
        asset: "relief.png",
        texCoord: 0,
        colorSpace: "linear",
      });
      assert.equal(requests.get("glow.png"), material.emissiveTexture);
    } finally {
      rendered.dispose();
    }
  });

  test("keeps linear volume tint independent of the base color and geometry maps", (): void => {
    const plain = buildRenderMaterial(material);
    const glass = buildRenderMaterial({
      ...material, transmission: 1, thickness: 0.04, thicknessTexture: "depth",
      volumeAttenuation: { color: { r: 0, g: 0.25, b: 1, a: null, hex: null }, distance: 0.02 },
    }, (entry: IAutoMovieTextureReference) => entry.asset === "depth" ? new THREE.Texture() : undefined);
    const clone = glass.clone();
    try {
      assert.equal(plain.attenuationDistance, Infinity);
      assert.deepEqual(plain.attenuationColor.toArray(), [1, 1, 1]);
      assert.deepEqual(glass.attenuationColor.toArray(), [0, 0.25, 1]);
      assert.equal(glass.attenuationDistance, 0.02);
      assert.equal(glass.thicknessMap?.colorSpace, THREE.NoColorSpace);
      assert.ok(glass.color.equals(plain.color));
      clone.attenuationColor.setRGB(1, 1, 1);
      assert.equal(glass.attenuationColor.r, 0);
      const compiled = compileMaterialShaderSource(glass);
      assert.ok(compiled.fragmentShader.includes("transmissionDistance == 0.0"));
      assert.ok(compiled.fragmentShader.includes("return mix( transmittance, vec3( 0.0 ), blocked )"));
    } finally {
      clone.dispose();
      glass.thicknessMap?.dispose();
      glass.dispose();
      plain.dispose();
    }
  });

  test("lists every texture it resolves and leaves unstated inputs at the defaults of three", (): void => {
    const full: IAutoMovieMaterial = {
      ...material,
      metallicRoughnessTexture: "metal", occlusionTexture: "ao", thicknessTexture: "depth",
      specularIntensityTexture: "shine", detailNormalTexture: "weave",
      anisotropy: { strength: 0.5, rotationDeg: 90, texture: "brush" },
    };
    const asked: string[] = [];
    const drawn: THREE.MeshPhysicalMaterial = buildRenderMaterial(full, ({ asset }: IAutoMovieTextureReference): undefined => {
      asked.push(asset);
      return undefined;
    });
    const bare: THREE.MeshPhysicalMaterial = buildRenderMaterial({
      ...material, baseColorTexture: null, normalTexture: null, emissiveTexture: null,
    });
    const stock: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ name: material.id });
    try {
      assert.deepEqual(asked, materialTextureBindings(full).map((binding) =>
        typeof binding === "string" ? binding : binding.asset));
      assert.equal(asked.length, 9);
      assert.equal(drawn.anisotropyRotation, Math.PI / 2);
      const { uuid: _a, ...left } = bare.toJSON();
      const { uuid: _b, ...right } = stock.toJSON();
      assert.deepEqual(left, right);
    } finally {
      drawn.dispose();
      bare.dispose();
      stock.dispose();
    }
  });

  test("scales the specular strength by the alpha of its linear map", (): void => {
    const shine: THREE.Texture = new THREE.Texture();
    const requests: IAutoMovieTextureReference[] = [];
    const nails: THREE.MeshPhysicalMaterial = buildRenderMaterial({
      ...material, baseColorTexture: null, normalTexture: null, emissiveTexture: null,
      specularIntensity: 0.5, specularIntensityTexture: "shine",
    }, (entry: IAutoMovieTextureReference): THREE.Texture => {
      requests.push(entry);
      return shine;
    });
    try {
      assert.deepEqual(requests, [{ asset: "shine", texCoord: 0, colorSpace: "linear" }]);
      assert.equal(nails.specularIntensity, 0.5);
      assert.equal(nails.specularIntensityMap, shine);
      assert.equal(nails.roughnessMap, null);
    } finally {
      nails.dispose();
      shine.dispose();
    }
  });

  test("gives a clear coat a roughness of its own", (): void => {
    const bare: IAutoMovieMaterial = { ...material, baseColorTexture: null, normalTexture: null, emissiveTexture: null };
    const satin: THREE.MeshPhysicalMaterial = buildRenderMaterial({ ...bare, clearcoat: 1, clearcoatRoughness: 0.25 });
    const lacquer: THREE.MeshPhysicalMaterial = buildRenderMaterial({ ...bare, clearcoat: 1 });
    try {
      assert.deepEqual([satin.clearcoat, satin.clearcoatRoughness, satin.roughness], [1, 0.25, 1]);
      assert.equal(lacquer.clearcoatRoughness, 0);
    } finally {
      satin.dispose();
      lacquer.dispose();
    }
  });

  test("binds no texture map without a resolver", (): void => {
    const rendered: THREE.MeshPhysicalMaterial = buildRenderMaterial(material);
    try {
      assert.equal(rendered.map, null);
      assert.equal(rendered.normalMap, null);
      assert.equal(rendered.emissiveMap, null);
    } finally {
      rendered.dispose();
    }
  });
});

describe("detail normal maps", (): void => {
  /**
   * Material construction registers a detail normal map with its own UV transform
   * or uses it as the normal-map fallback; these cases observe registration
   * metadata.
   *
   * Scenarios:
   *
   * 1. With a normal map and a detail map, the built material keeps the normal map,
   *    carries the detail texture and its scale, and exposes the detail program
   *    key; subsurface and detail registrations contribute ordered cache-key
   *    components. No shader compilation is performed here.
   * 2. A detail map alone becomes the normal map at the detail scale, with no patch.
   * 3. Validation reads the detail binding as a linear data map, refusing an sRGB
   *    one, and refuses a negative detail scale while admitting a nonnegative
   *    one.
   *
   */
  test("registers a detail normal map with its own UV transform or as the normal-map fallback", (): void => {
    const base: IAutoMovieMaterial = createModel().materials[0]!;
    function resolve(binding: AutoMovieTextureBinding): THREE.Texture {
      const texture: THREE.Texture = new THREE.Texture();
      texture.name = typeof binding === "string" ? binding : binding.asset;
      return texture;
    }
    const both: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      {
        ...base,
        normalTexture: reference("coarse", 1),
        detailNormalTexture: reference("fine", 180),
        detailNormalScale: 0.5,
      },
      resolve,
    );
    assert.ok(both.normalMap?.name === "coarse" &&
        both.userData.detailNormal.texture.name === "fine" &&
        nclose(both.userData.detailNormal.scale, 0.5, 0) &&
        nclose(both.userData.detailNormal.texture.repeat.x, 180, 0) &&
        both.customProgramCacheKey() === "automovie-detail-normal+automovie-slope-variance",
    );
    const translucent: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      {
        ...base,
        subsurfaceRadius: { r: 0.003, g: 0.001, b: 0.0005 },
        normalTexture: reference("coarse", 1),
        detailNormalTexture: reference("fine", 180),
      },
      resolve,
    );
    assert.deepEqual(translucent.customProgramCacheKey(),
      "automovie-detail-normal+automovie-subsurface+automovie-slope-variance",
    );

    const alone: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      {
        ...base,
        detailNormalTexture: reference("fine", 180),
        detailNormalScale: 0.7,
      },
      resolve,
    );
    assert.ok(alone.normalMap?.name === "fine" &&
        nclose(alone.normalScale.x, 0.7, ulps(1, 2)) &&
        alone.userData.detailNormal === undefined,
    );

    const model: ReturnType<typeof createModel> = createModel();
    function validate(
      patch: Partial<IAutoMovieMaterial>,
    ): ReturnType<typeof AutoMovieGeometryModelValidationOperations.validateModel> {
      return AutoMovieGeometryModelValidationOperations.validateModel({
        model: {
          ...model,
          materials: [{ ...model.materials[0]!, ...patch } as IAutoMovieMaterial],
        },
      });
    }
    assert.ok(hasViolation(
        validate({
          detailNormalTexture: { ...reference("fine", 180), colorSpace: "srgb" },
        }),
        "type",
        ".detailNormalTexture.colorSpace",
      ) &&
        hasViolation(
          validate({ detailNormalScale: -1 }),
          "range",
          ".detailNormalScale",
        ) &&
        validate({ detailNormalScale: 0.5 }).success,
    );
  });

  function reference(asset: string, repeat: number): IAutoMovieTextureReference {
    return {
      asset,
      texCoord: 0,
      colorSpace: "linear",
      transform: {
        offset: { x: 0, y: 0 },
        scale: { x: repeat, y: repeat },
        rotationDeg: 0,
      },
      sampler: {
        wrapS: "repeat",
        wrapT: "repeat",
        minFilter: "linearMipmapLinear",
        magFilter: "linear",
      },
    };
  }
});

describe("procedural shaders", (): void => {
  /**
   * A material with a procedural surface compiles one shader patch whose uniforms
   * put each fragment at the sample point of the engine's CPU reference, and
   * whose program key separates pattern structures and sheet sampling.
   *
   * Scenarios:
   *
   * 1. Building a material with a wood `module` piece and running its compile hook
   *    on three's own physical program splices the sample point into the vertex
   *    stage and the pattern, colour, roughness and bump into the fragment stage,
   *    after the chunks they extend.
   * 2. The sample point the uniforms give, `(uvTransform · (u, v, 1)).xy × tile +
   *    pieceOffset` with the normal offset as third coordinate, yields through
   *    `AutoMovieGeometryMaterial.proceduralPattern` the same value as
   *    `AutoMovieGeometryMaterial.sampleProceduralSurface` at 64 UV points, within
   *    1e-12.
   * 3. The colour, roughness and relief uniforms equal the surface's.
   * 4. Two stone materials with different seeds share a program key, a stone and a
   *    wood material do not, and a piece material's key differs from an
   *    object-space one.
   *
   * The compiled program's pixels are not observed here: a float-target capture
   * on a real GPU, under the visual-debugging skill, compares the shader's base
   * colour with the CPU samples.
   *
   */
  test("compiles one procedural patch whose uniforms match the engine's CPU reference sample points", (): void => {
    const fractal: IAutoMovieProceduralPattern.IFractal = { layer: 1, octaves: 4, lacunarity: 2, gain: 0.5 };
    const rings: IAutoMovieProceduralPattern = AutoMovieGeometryProceduralPattern.rings({ ...fractal, axis: { x: 1, y: 0.2, z: 0 }, amplitude: 0.3, wander: 4 });
    const stones: IAutoMovieProceduralPattern = AutoMovieGeometryProceduralPattern.joints({ ...fractal, share: 0.25 });
    const piece: IAutoMovieSampleProceduralSurface.IPieceSurface = {
      ...surface(rings, 31),
      piece: {
        sheet: "module",
        tile: { u: 1.2, v: 0.8 },
        transform: {
          id: "floor/b-3-1",
          offset: { x: 0.35, y: -0.1 },
          scale: { x: -0.8, y: 0.25 },
          rotationDeg: 30,
        },
      },
    };
    const material: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      record(piece),
    );
    const shader: IAutoMovieRenderMaterialShaderSource = compile(material);

    // 1. Splices after the chunks they extend.
    assert.ok(/#include <begin_vertex>\s*vAutoMovieProceduralPoint = vec3\(/.test(
        shader.vertexShader,
      ),
    );
    assert.ok(/#include <map_fragment>\s*float autoMovieProceduralValue/.test(
        shader.fragmentShader,
      ) &&
        /#include <roughnessmap_fragment>\s*roughnessFactor = mix/.test(
          shader.fragmentShader,
        ) &&
        /#include <normal_fragment_maps>\s*normal = autoMovieProceduralBump/.test(
          shader.fragmentShader,
        ),
    );

    // 2. The uniforms reproduce the CPU sample point.
    const uniforms: Record<string, THREE.IUniform> = shader.uniforms;
    const transform: THREE.Matrix3 = uniforms.uProceduralUvTransform!.value;
    const tile: THREE.Vector2 = uniforms.uProceduralTile!.value;
    const shift: THREE.Vector3 = uniforms.uProceduralPieceOffset!.value;
    let agree: boolean = true;
    for (let index: number = 0; index < 64; ++index) {
      const u: number = (index % 8) / 7;
      const v: number = Math.floor(index / 8) / 7;
      const sheet: THREE.Vector3 = new THREE.Vector3(u, v, 1).applyMatrix3(
        transform,
      );
      const value: number = AutoMovieGeometryMaterial.proceduralPattern(piece, [
        sheet.x * tile.x + shift.x,
        sheet.y * tile.y + shift.y,
        0.004 + shift.z,
      ]);
      agree &&= nclose(
        value,
        AutoMovieGeometryMaterial.sampleProceduralSurface({
          type: "piece",
          surface: piece,
          uv: { u, v },
          offset: 0.004,
        }).value,
        1e-12,
      );
    }
    assert.ok(agree,
    );

    // 3. The interpolated pairs.
    function vector(name: string): number[] {
      return uniforms[name]!.value.toArray();
    }
    const roughnessMatches: boolean = uniforms.uProceduralRoughness!.value.equals(
      new THREE.Vector2(0.45, 0.85),
    );
    assert.ok([
        [vector("uProceduralColor1"), [0.6, 0.42, 0.24]],
      ].every(([a, b]: number[][]): boolean =>
        a!.every((value: number, k: number): boolean =>
          nclose(value, b![k]!, 1e-12),
        ),
      ) &&
        roughnessMatches &&
        uniforms.uProceduralRelief!.value === 0.001 &&
        uniforms.uProceduralSeed!.value === 31,
    );

    // 4. Program keys.
    function key(one: IAutoMovieProceduralSurface): string {
      return AutoMovieRenderMaterial.build(record(one)).customProgramCacheKey();
    }
    assert.ok(key(surface(stones, 1)) === key(surface(stones, 2)) &&
        key(surface(stones, 1)) !== key(surface(rings, 1)) &&
        key(surface(rings, 1)) !== key({ ...piece, seed: 1 }),
    );
    material.dispose();
  });

  /** Run a material's compile hook on three's physical program. */
  function compile(
    material: THREE.Material,
  ): IAutoMovieRenderMaterialShaderSource {
    const shader: IAutoMovieRenderMaterialShaderSource =
      compileMaterialShaderSource(material);
    return shader;
  }

  /** A surface of a pattern and seed. */
  function surface(
    pattern: IAutoMovieProceduralPattern,
    seed: number,
  ): IAutoMovieProceduralSurface {
    function color(value: number): IAutoMovieColor {
      return {
        r: value,
        g: value * 0.7,
        b: value * 0.4,
        a: 1,
        hex: null,
      };
    }
    return {
      pattern,
      seed,
      scale: 0.02,
      colors: [color(0.2), color(0.6)],
      roughness: { atZero: 0.45, atOne: 0.85 },
      relief: 0.001,
    };
  }

  /** A material record carrying a surface. */
  function record(procedural: IAutoMovieProceduralSurface): IAutoMovieMaterial {
    return {
      id: "finish",
      name: null,
      baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
      metallic: 0,
      roughness: 0.5,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
      procedural,
    };
  }
});
