import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieRenderStyleCartoon,
  IAutoMovieRenderStyleIllustration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import {
  AutoMovieRenderMaterial,
  AutoMovieRenderStyle,
  AutoMovieRenderTextureCache,
  type IAutoMovieRenderMaterialShaderSource,
} from "../../index";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { exactPaletteMaterial } from "../formation-instancing/exactPaletteMaterial";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { materialTextureBindings } from "../material-textures/materialTextureBindings";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { CARTOON_TONES } from "./CARTOON_TONES";

const BASE: IAutoMovieMaterial = {
  id: "local", name: "surface", baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
  baseColorTexture: null, emissive: null, metallic: 0, roughness: 1, opacity: 0.4,
};

const STYLE: IAutoMovieRenderStyleCartoon = {
  type: "cartoon", line: null, shadow: BASE.baseColor, steps: 2, detail: 3,
};

interface IDraw {
  readonly material: THREE.Material;
  readonly shader: IAutoMovieRenderMaterialShaderSource;
}

/** Compile the public material under the same bindings a beauty draw presents to Three. */
function draw(
  meshes: THREE.Mesh[],
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  viewport: THREE.Vector4,
  style: IAutoMovieRenderStyleCartoon | null = STYLE,
): IDraw[] {
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(...meshes);
  const source = meshes.map((mesh) => mesh.material);
  AutoMovieRenderStyle.bind(scene, style);
  const draws: IDraw[] = [];
  const renderer = {
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.copy(viewport),
    render: (): void => {
      for (const mesh of meshes) {
        const material: THREE.Material = mesh.material as THREE.Material;
        material.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh, null as unknown as THREE.Group);
        draws.push({ material, shader: compileMaterialShaderSource(material) });
      }
    },
  } as unknown as THREE.WebGLRenderer;
  drawBeautyScene(renderer, scene, camera);
  for (const [index, mesh] of meshes.entries()) assert.equal(mesh.material, source[index]);
  return draws;
}

describe("illustrated cartoon surfaces", (): void => {
  const view: THREE.Vector4 = new THREE.Vector4(0, 0, 800, 400);
  const pattern: IAutoMovieRenderStyleIllustration.IPattern = {
    spacing: 0.125, angleDeg: 0, coverage: 0.5,
  };

  test("retains the captured image through copies and seeks, then releases it with the shot", async (): Promise<void> => {
    let loads: number = 0;
    const data: THREE.Texture = new THREE.DataTexture(new Uint8Array([128, 255, 64, 0]), 1, 1);
    const cache: AutoMovieRenderTextureCache = new AutoMovieRenderTextureCache(async () => {
      ++loads;
      return data;
    });
    const definition: IAutoMovieMaterial = { ...BASE, illustration: { matcap: "sphere" } };
    const bindings = materialTextureBindings(definition);
    await cache.prime([...bindings, ...bindings]);
    const original: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(definition, cache.resolveShared);
    const restored: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      JSON.parse(JSON.stringify(definition)), cache.resolveShared,
    );
    const meshes: THREE.Mesh[] = [
      new THREE.Mesh(new THREE.SphereGeometry(), original),
      new THREE.Mesh(new THREE.BoxGeometry(), copyRenderMaterial(original)),
      new THREE.Mesh(new THREE.PlaneGeometry(), exactPaletteMaterial(restored, true)),
    ];
    meshes[1]!.geometry.deleteAttribute("uv");
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const first: IDraw[] = draw(meshes, camera, view);
    const texture: THREE.Texture = first[0]!.shader.uniforms.automovieMatcap!.value;
    assert.equal(texture.source, data.source);
    assert.equal(texture.colorSpace, THREE.SRGBColorSpace);
    const version: number = texture.version;
    let releases: number = 0;
    let copies: number = 0;
    texture.addEventListener("dispose", (): void => { ++releases; });
    for (const { material } of first)
      material.addEventListener("dispose", (): void => { ++copies; });
    try {
      for (const second of [3, 0, 1, 3]) {
        for (const mesh of meshes) mesh.rotation.y = second;
        draw(meshes, camera, view).forEach(({ material, shader }, i) => {
          assert.equal(material, first[i]!.material);
          assert.equal(material.opacity, BASE.opacity);
          assert.equal(shader.uniforms.automovieMatcap!.value, texture);
        });
      }
      assert.equal(loads, 1);
      assert.equal(texture.version, version);
      for (const { material, shader } of draw(meshes, camera, view, null)) {
        assert.equal(shader.uniforms.automovieMatcap, undefined);
        assert.equal(material.opacity, BASE.opacity);
      }
    } finally {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      restored.dispose();
      assert.equal(releases, 0);
      await cache.dispose();
    }
    assert.equal(copies, 3);
    assert.equal(releases, 1);
  });

  test("keeps the screen origin fixed across cropped, supersampled and restored views", (): void => {
    const material = AutoMovieRenderMaterial.build({ ...BASE, illustration: { dots: pattern } });
    const sheet: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera();
    function at(viewport: THREE.Vector4, x: number, y: number): number[] {
      const frame: THREE.Vector4 = draw([sheet], camera, viewport)[0]!.shader.uniforms.automoviePrintFrame!.value;
      return [frame.x * x + frame.z, frame.y * y + frame.w];
    }
    try {
      // The same point lies 200 px from the full left and 160 px from the top.
      const full: number[] = at(view, 200, 240);
      camera.setViewOffset(800, 400, 137, 51, 301, 164);
      for (const scale of [1, 2]) {
        const cropped: number[] = at(new THREE.Vector4(21, 11, 301 * scale, 164 * scale),
          21 + 63 * scale, 11 + 55 * scale);
        for (const [i, coordinate] of cropped.entries())
          assert.ok(Math.abs(coordinate - full[i]!) <= Number.EPSILON);
      }
      camera.clearViewOffset();
      assert.deepEqual(at(view, 200, 240), full);
    } finally {
      material.dispose();
      sheet.geometry.dispose();
    }
  });

  test("keeps missing image and coordinate faults local and preserves the remaining operations", async (): Promise<void> => {
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const cache: AutoMovieRenderTextureCache = new AutoMovieRenderTextureCache(async () => {
      throw new Error("offline");
    });
    await cache.prime(["absent"]);
    const request: IAutoMovieMaterial = { ...BASE, illustration: {
      matcap: "absent", hatch: pattern, levels: 3, detail: 0,
    } };
    const failed = AutoMovieRenderMaterial.build(request, cache.resolve);
    const mapped = AutoMovieRenderMaterial.build(request);
    const plain = AutoMovieRenderMaterial.build(BASE);
    const tube: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(), failed);
    const disc: THREE.Mesh = new THREE.Mesh(new THREE.CircleGeometry(), mapped);
    const board: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), plain);
    tube.geometry.deleteAttribute("uv");
    try {
      const [bare, painted, control] = draw([tube, disc, board], cam, view);
      for (const owner of [failed, mapped])
        assert.deepEqual(readDrawFaults(owner).map(({ code, about }) => [code, about]),
          [["texture-missing", "absent"]]);
      assert.deepEqual(readDrawFaults(tube).map(({ code }) => code), ["cartoon-hatch-uv"]);
      assert.deepEqual(readDrawFaults(disc), []);
      assert.deepEqual(readDrawFaults(plain), []);
      assert.doesNotMatch(bare!.shader.vertexShader, /vHatchUv/u);
      assert.match(painted!.shader.vertexShader, /vHatchUv/u);
      assert.equal(painted!.shader.uniforms.automovieToneIntervals!.value, 2);
      assert.equal(painted!.shader.uniforms.automovieCartoonDetail!.value, 0);
      assert.equal(control!.shader.uniforms.automovieCartoonDetail!.value, 3);
      assert.doesNotMatch(painted!.shader.fragmentShader, /automovieMatcap|cartoonPaint\( vMapUv/u);
      assert.match(control!.shader.fragmentShader, /cartoonPaint\( vMapUv/u);
      tube.material = plain;
      draw([tube], cam, view);
      assert.deepEqual(readDrawFaults(tube), []);
    } finally {
      for (const mesh of [tube, disc, board]) mesh.geometry.dispose();
      for (const material of [plain, mapped, failed]) material.dispose();
      await cache.dispose();
    }
  });

  test("samples a constant hatch coordinate over the half-open stripe", (): void => {
    const material = AutoMovieRenderMaterial.build({
      ...BASE, illustration: {
        palette: [BASE.baseColor], hatch: { ...pattern, spacing: 1 },
      },
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    const uv = sheet.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; ++i) uv.setXY(i, 0.5, 0.5);
    try {
      const { shader } = draw([sheet], new THREE.PerspectiveCamera(), view)[0]!;
      assert.deepEqual(shader.uniforms.automovieHatchAxis!.value, new THREE.Vector2(1, 0));
      assert.equal(shader.uniforms.automovieHatchInk!.value.w, 0.5);
      // Evaluate both zero-footprint scalar step expressions at their exact boundaries.
      const points = [...shader.fragmentShader.matchAll(
        /width\.([xy])\s*==\s*0\.0\s*\?\s*([^:]+):/gu,
      )];
      assert.deepEqual(points.map((row) => row[1]), ["x", "y"]);
      const samples = points.map(([, axis, source]) => {
        const expression = source!.replace(/\s/gu, "");
        const coordinate = `fract(centre.${axis})`;
        function ink(point: number, density: number): number {
          const centre = point - 0.5 + 0.5 * density;
          const value = centre - Math.floor(centre);
          if (expression === `step(${coordinate},density)`) return Number(density >= value);
          assert.equal(expression, `1.0-step(density,${coordinate})`);
          return 1 - Number(value >= density);
        }
        return [ink(0.5, 0), ink(0.25, 0.5), ink(0.5, 0.5), ink(0.75, 0.5), ink(0, 1)];
      });
      assert.deepEqual(samples, [[0, 1, 1, 0, 1], [0, 1, 1, 0, 1]]);
    } finally {
      material.dispose();
      sheet.geometry.dispose();
    }
  });

  test("uses the selected softness for both roughness and numeric highlights", (): void => {
    const material = AutoMovieRenderMaterial.build({ ...BASE, roughness: 0 });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    const camera = new THREE.PerspectiveCamera();
    try {
      const radii = [];
      for (const specular of [undefined, AutoMovieGeometryMath.cos(CARTOON_TONES.spot), null])
        for (const softness of [0, 0.125]) {
          const { shader } = draw([sheet], camera, view, {
            ...STYLE, bands: { softness, ...(specular === undefined ? {} : { specular }) },
          })[0]!;
          const step = /cartoonStep\( (?:cartoonSpot|automovieCartoonSpecular), cartoonHalf, (\S+) \)/u.exec(shader.fragmentShader);
          if (specular === null) {
            assert.equal(step, null);
            continue;
          }
          assert.ok(step);
          assert.equal(shader.uniforms.automovieCartoonSpecular?.value, specular);
          radii.push(step[1] === "automovieCartoonSoftness.y"
            ? shader.uniforms.automovieCartoonSoftness!.value.y : Number(step[1]));
        }
      assert.deepEqual(radii, [0, 0.125, 0, 0.125]);
    } finally {
      material.dispose();
      sheet.geometry.dispose();
    }
  });

  test("guards both highlights against a missing key, cast shadow and an undefined bisector", () => {
    const material = AutoMovieRenderMaterial.build({ ...BASE, roughness: 0 });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    try {
      const guards = [];
      for (const specular of [0.5, undefined]) {
        const { shader } = draw([sheet], new THREE.OrthographicCamera(), view, {
          ...STYLE, bands: { softness: 0, ...(specular === undefined ? {} : { specular }) },
        })[0]!;
        const fragment = shader.fragmentShader;
        // A parallel view has one ray. A key directly opposite it has no half vector.
        // A white light above a glossy white surface behind an opaque caster
        // contributes no highlight, even at the centre of the lobe.
        guards.push({
          parallel: /cartoonView = isOrthographic/u.test(fragment),
          bisector: /cartoonLength > 0\.0 \? dot\(/u.test(fragment),
          lit: /cartoonBest > 0\.0 && cartoonFacing > 0\.0 && cartoonLength > 0\.0/u.test(fragment),
          open: /outgoingLight = mix\([^;]*cartoonOpen[^;]*\);/u.test(fragment),
        });
      }
      const visible = { parallel: true, bisector: true, lit: true, open: true };
      assert.deepEqual(guards, [visible, visible]);
    } finally {
      material.dispose();
      sheet.geometry.dispose();
    }
  });

  test("shares programs by operations while keeping same-name paints independent", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const declarations: IAutoMovieRenderStyleIllustration[] = [
      { levels: 3, dots: pattern }, { levels: 8, dots: { ...pattern, angleDeg: 90 } },
      { levels: 3, dots: { ...pattern, coverage: 0 } },
      { levels: 1, dots: { ...pattern, spacing: 0 }, detail: -1 },
      {},
    ];
    const geometry = new THREE.BoxGeometry();
    const meshes: THREE.Mesh[] = declarations.map((illustration) =>
      new THREE.Mesh(geometry, AutoMovieRenderMaterial.build({ ...BASE, illustration })));
    try {
      const draws: IDraw[] = draw(meshes, camera, view);
      const keys: string[] = draws.map(({ material }) => material.customProgramCacheKey());
      assert.equal(keys[0], keys[1]);
      assert.notEqual(keys[0], keys[2]);
      assert.notEqual(keys[2], keys[4]);
      assert.equal(keys[3], keys[4]);
      assert.deepEqual(draws.slice(0, 3).map(({ shader }) =>
        shader.uniforms.automovieToneIntervals!.value), [2, 7, 2]);
      assert.deepEqual(readDrawFaults(meshes[3]!.material as THREE.Material).map(({ about }) => about),
        ["dots.spacing", "levels", "detail"]);
    } finally {
      geometry.dispose();
      for (const mesh of meshes) (mesh.material as THREE.Material).dispose();
    }
  });
});
