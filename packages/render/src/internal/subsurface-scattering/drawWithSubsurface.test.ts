import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { SUBSURFACE_UNIFORMS } from "./SUBSURFACE_UNIFORMS";
import { applySubsurfaceShading } from "./applySubsurfaceShading";
import { disposeSubsurfaceStage } from "./disposeSubsurfaceStage";
import { drawWithSubsurface } from "./drawWithSubsurface";
import { measureSubsurfacePixels } from "./measureSubsurfacePixels";

describe("drawWithSubsurface", (): void => {
  /** A ball of wax before a wall, seen from two metres by 60 degrees. */
  function harness(radius: number) {
    const wax: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applySubsurfaceShading(wax, { r: radius, g: 0, b: 0 });
    const ball: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1), wax);
    const wall: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4));
    wall.position.z = -1;
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(ball, wall);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
    camera.position.z = 2;
    camera.updateMatrixWorld();
    const passes: { mode: number; listed: string[]; casting: string[] }[] = [];
    const names: Map<THREE.Object3D, string> = new Map([[ball, "ball"], [wall, "wall"]]);
    function visible(): string[] {
      return [...names].filter(([object]) => object.layers.test(camera.layers)).map(([, name]) => name);
    }
    let target: THREE.WebGLRenderTarget | null = null;
    const renderer = {
      autoClear: false,
      shadowMap: { autoUpdate: true, render: (): void => { passes.at(-1)!.casting = visible(); } },
      getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 1000, 1000),
      getDrawingBufferSize: (out: THREE.Vector2): THREE.Vector2 => out.set(1000, 1000),
      getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
      getActiveCubeFace: (): number => 0,
      getActiveMipmapLevel: (): number => 0,
      setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => { target = next; },
      getClearColor: (out: THREE.Color): THREE.Color => out.set(0x336699),
      getClearAlpha: (): number => 1,
      setClearColor: (): void => {},
      render: (drawn: THREE.Object3D): void => {
        if (drawn !== scene) return;
        if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld();
        passes.push({ mode: SUBSURFACE_UNIFORMS.subsurfaceMode.value, listed: visible(), casting: [] });
        if (renderer.shadowMap.autoUpdate) renderer.shadowMap.render();
      },
    };
    const gl: THREE.WebGLRenderer = renderer as unknown as THREE.WebGLRenderer;
    return { scene, camera, ball, wall, gl, renderer, passes, target: (): THREE.WebGLRenderTarget | null => target };
  }

  test("reads the inspected layer during scattering and restores visibility after a failed draw", (): void => {
    const set: ReturnType<typeof harness> = harness(0.01);
    const { camera, scene, wall, gl }: ReturnType<typeof harness> = set;
    const material: THREE.Material = wall.material as THREE.Material;
    function read(): THREE.Material | null {
      return AutoMovieRenderInspection.visibleMaterial(wall, camera);
    }
    const failure: Error = new Error("lost draw");
    set.renderer.render = (drawn: THREE.Object3D): void => {
      if (drawn !== scene) return;
      assert.equal(wall.layers.test(camera.layers), false);
      assert.equal(read(), material);
      camera.layers.set(1);
      assert.equal(read(), null);
      camera.layers.set(0);
      material.visible = false;
      assert.equal(read(), null);
      material.visible = true;
      throw failure;
    };
    try {
      assert.throws((): void => drawWithSubsurface(gl, scene, camera, (): void => {}), failure);
      assert.equal(read(), material);
      wall.layers.disableAll();
      assert.equal(read(), null);
    } finally {
      disposeSubsurfaceStage(gl);
    }
  });

  test("draws the scattering surface alone under every shadow, then the scene with its spread light", (): void => {
    const set = harness(0.01);
    const cast = set.renderer.shadowMap.render;
    drawWithSubsurface(set.gl, set.scene, set.camera, (): void => {
      assert.equal(set.target(), null);
      assert.ok(SUBSURFACE_UNIFORMS.subsurfaceLight.value !== null);
      set.gl.render(set.scene, set.camera);
    });
    assert.deepEqual(set.passes, [
      { mode: 1, listed: ["ball"], casting: ["ball", "wall"] },
      { mode: 2, listed: ["ball", "wall"], casting: [] },
    ]);
    assert.equal(SUBSURFACE_UNIFORMS.subsurfaceMode.value, 0);
    assert.equal(set.renderer.shadowMap.autoUpdate, true);
    assert.equal(set.renderer.shadowMap.render, cast);
    assert.equal(set.renderer.autoClear, false);
    disposeSubsurfaceStage(set.gl);
  });

  test.each([0.01, 0.0001])("brings the matrices up to date once for a radius of %d", (radius: number): void => {
    const set = harness(radius);
    const update = set.scene.updateMatrixWorld.bind(set.scene);
    let updates: number = 0;
    set.scene.updateMatrixWorld = (...props: Parameters<typeof update>): void => {
      ++updates;
      update(...props);
    };
    set.ball.position.x = 0.1;
    drawWithSubsurface(set.gl, set.scene, set.camera, (): void => set.gl.render(set.scene, set.camera));
    assert.equal(updates, 1);
    assert.equal(set.ball.matrixWorld.elements[12], 0.1);
    assert.equal(set.scene.matrixWorldAutoUpdate, true);
    disposeSubsurfaceStage(set.gl);
  });

  test("puts the scene back when the first pass fails", (): void => {
    const set = harness(0.01);
    const failure: Error = new Error("lost");
    set.renderer.render = (): void => { throw failure; };
    assert.throws((): void => drawWithSubsurface(set.gl, set.scene, set.camera, (): void => {}), failure);
    assert.ok(set.scene.children.every(({ layers }) => layers.mask === 1));
    assert.equal(SUBSURFACE_UNIFORMS.subsurfaceMode.value, 0);
    assert.equal(set.scene.matrixWorldAutoUpdate, true);
    disposeSubsurfaceStage(set.gl);
  });

  test("draws once when the light spreads less than half a pixel", (): void => {
    const set = harness(0.0001);
    // At 1.8 m a pixel is 2 tan(30 deg) 1.8 / 1000 = 2.08 mm.
    const pixels: number = measureSubsurfacePixels(set.ball, 0.0001, set.camera, 1000);
    assert.ok(Math.abs(pixels - 0.0001 / ((2 * Math.tan(Math.PI / 6) * 1.8) / 1000)) < 1e-6);
    drawWithSubsurface(set.gl, set.scene, set.camera, (): void => set.gl.render(set.scene, set.camera));
    assert.deepEqual(set.passes.map(({ mode }): number => mode), [0]);
  });
});
