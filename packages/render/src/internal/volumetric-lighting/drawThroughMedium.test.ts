import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import type { IFilmHaze } from "./IFilmHaze";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import { applySceneMedia } from "./applySceneMedia";
import { drawThroughMedium } from "./drawThroughMedium";
import { prepareFilmHaze } from "./prepareFilmHaze";

interface IPass {
  listed: string[];
  casting: string[];
  background: unknown;
  autoClear: boolean;
  on: number;
}

/** A wall behind a window and a flame, and a mesh with a solid and a thin part. */
function harness(media: number) {
  const window: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ transmission: 1 });
  const flame: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending });
  const materials: Record<string, THREE.Material> = {
    wall: new THREE.MeshStandardMaterial(),
    window,
    flame,
    solid: new THREE.MeshStandardMaterial(),
    thin: new THREE.MeshStandardMaterial({ transparent: true }),
  };
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0x336699);
  scene.backgroundIntensity = 2;
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const parts: THREE.Mesh = new THREE.Mesh(geometry, [materials.solid!, materials.thin!]);
  scene.add(
    new THREE.Mesh(geometry, materials.wall!), new THREE.Mesh(geometry, window),
    new THREE.Mesh(geometry, flame), parts,
  );
  applySceneMedia(scene, Array.from({ length: media }, () => ({ scattering: 0.1, absorption: 0, anisotropy: 0 })));
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const pass: Pick<IFilmMediumPass, "hazes"> = { hazes: new Map() };
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 2, { count: 2 });
  const uniforms: Record<string, THREE.IUniform> = Object.fromEntries(
    ["ProjectionInverse", "CameraWorld", "Eye", "Orthographic", "Extinction", "Placed", "ToPlace"].map((name) => [`u${name}`, { value: name }]),
  );
  const passes: IPass[] = [];
  function listed(): string[] {
    return scene.children.flatMap((child): string[] =>
      child instanceof THREE.Mesh && child.layers.test(camera.layers)
        ? [child.material].flat().flatMap((one: THREE.Material): string[] =>
            Object.entries(materials).filter(([, each]): boolean => each === one).map(([name]): string => name))
        : [],
    );
  }
  const renderer = {
    autoClear: true,
    shadowMap: { autoUpdate: true, render: (): void => { passes.at(-1)!.casting = listed(); } },
    render: (): void => {
      passes.push({ listed: listed(), casting: [], background: scene.background, autoClear: renderer.autoClear, on: haze()?.cells.automovieHazeOn.value ?? 0 });
      if (renderer.shadowMap.autoUpdate) renderer.shadowMap.render();
    },
  };
  const haze = (): IFilmHaze | undefined => pass.hazes.get(media);
  const march = (): IFilmHaze | null => {
    passes.push({ listed: ["march"], casting: [], background: null, autoClear: true, on: 0 });
    return media === 0 ? null : prepareFilmHaze(pass, target, media, uniforms);
  };
  return {
    scene, materials, passes, renderer, target, haze,
    draw: (): void => drawThroughMedium(renderer as unknown as THREE.WebGLRenderer, scene, camera, march),
  };
}

describe("drawThroughMedium", (): void => {
  test("marches between the opaque surfaces and those that show what is behind them", (): void => {
    const set = harness(1);
    const background: unknown = set.scene.background;
    set.draw();
    assert.deepEqual(set.passes.map(({ listed }) => listed), [["wall", "solid"], ["march"], ["window", "flame", "thin"]]);
    // A window still casts its shadow, and the maps are drawn once.
    assert.deepEqual(set.passes.map(({ casting }) => casting), [["wall", "window", "flame", "solid", "thin"], [], []]);
    assert.deepEqual(set.passes.map(({ on }) => on), [0, 0, 1]);
    assert.equal(set.passes[2]!.background, set.target.texture);
    assert.equal(set.passes[2]!.autoClear, false);
    assert.deepEqual(
      [set.scene.background, set.scene.backgroundIntensity, set.renderer.autoClear, set.renderer.shadowMap.autoUpdate],
      [background, 2, true, true],
    );
    assert.equal(set.haze()!.cells.automovieHazeOn.value, 0);
    assert.ok(set.scene.children.every(({ layers }): boolean => layers.mask === 1));
  });

  test("gives each late surface the haze by its blending, once", (): void => {
    const set = harness(2);
    set.draw();
    const { window, flame, wall } = set.materials;
    assert.deepEqual(readMaterialShaderPatches(window!), [set.haze()!.over]);
    assert.deepEqual(readMaterialShaderPatches(flame!), [set.haze()!.added]);
    assert.deepEqual(readMaterialShaderPatches(wall!), []);
    const version: number = window!.version;
    set.draw();
    assert.equal(window!.version, version);
  });

  test("draws a scene in clear air in one go", (): void => {
    const set = harness(0);
    set.draw();
    assert.deepEqual(set.passes.map(({ listed }) => listed), [["wall", "window", "flame", "solid", "thin"], ["march"]]);
  });

  test("puts everything back when the second draw fails", (): void => {
    const set = harness(1);
    const background: unknown = set.scene.background;
    const render = set.renderer.render;
    const failure: Error = new Error("lost");
    set.renderer.render = (): void => {
      if (set.passes.length === 2) throw failure;
      render();
    };
    assert.throws(set.draw, failure);
    assert.deepEqual([set.scene.background, set.renderer.autoClear, set.renderer.shadowMap.autoUpdate], [background, true, true]);
    assert.equal(set.haze()!.cells.automovieHazeOn.value, 0);
    assert.ok(set.scene.children.every(({ layers }): boolean => layers.mask === 1));
  });
});
