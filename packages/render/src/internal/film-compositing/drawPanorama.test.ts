import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { FittedSunShadow } from "../environment-lighting/FittedSunShadow";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { PANORAMA_FRAMES } from "./PANORAMA_FRAMES";
import { drawPanorama } from "./drawPanorama";

test("retires the panorama face and clear state even if returning to the canvas fails", () => {
  const draw = new Error("camera submission");
  const bind = new Error("framebuffer lost");
  let retired = 0;
  const renderer = {
    autoClear: false,
    getCurrentViewport: (box: THREE.Vector4) => box.set(0, 0, 128, 64),
    getRenderTarget: () => null,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => {
      if (!target) throw bind;
      target.addEventListener("dispose", () => { ++retired; });
    },
    render: () => assert.fail("no face to copy"),
  };
  let errors: unknown[] = [];
  try {
    drawPanorama(renderer, new THREE.Scene(), new PanoramaCamera(), false, () => { throw draw; });
  } catch (error) {
    errors = error instanceof AggregateError ? error.errors : [error];
  }
  assert.deepEqual({ errors, retired, clear: renderer.autoClear },
    { errors: [draw, bind], retired: 1, clear: false });
});

test("draws six views and copies each over the picture that was the target", (): void => {
  const picture: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(628, 314);
  let target: THREE.WebGLRenderTarget | null = picture;
  const copies: boolean[] = [];
  const renderer = {
    autoClear: true,
    getCurrentViewport: (into: THREE.Vector4): THREE.Vector4 => into.set(0, 0, 628, 314),
    getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      target = next;
    },
    render: (): void => {
      assert.equal(target, picture);
      copies.push(renderer.autoClear);
    },
  };
  const seen: Set<THREE.Camera> = new Set();
  // A map of a lamp serves all six views, and the maps of an unbounded sun follow each.
  const lamp: THREE.SpotLight = new THREE.SpotLight();
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
  sun.shadow = new FittedSunShadow() as unknown as THREE.DirectionalLightShadow;
  lamp.castShadow = sun.castShadow = true;
  const scene: THREE.Scene = new THREE.Scene().add(lamp, sun);
  const maps: [lamp: boolean, sun: boolean][] = [];
  drawPanorama(renderer, scene, new PanoramaCamera(), true, (view, width, height): void => {
    maps.push([lamp.shadow.autoUpdate, sun.shadow.autoUpdate]);
    assert.notEqual(target, picture);
    assert.equal(renderer.autoClear, true);
    assert.deepEqual([width, height], [200, 200]);
    seen.add(view);
  });
  // The next picture is drawn into the same view, and copied by the same program.
  const kept = PANORAMA_FRAMES.get(renderer)!;
  const { target: face } = kept.face!;
  let next: THREE.WebGLRenderTarget | null = null;
  drawPanorama(renderer, scene, new PanoramaCamera(), true, (): void => { next = target; });
  assert.equal(next, face);
  assert.equal(PANORAMA_FRAMES.get(renderer), kept);
  copies.splice(6);

  assert.equal(seen.size, 6);
  assert.deepEqual(maps, [[true, true], ...new Array(5).fill([false, true])]);
  assert.equal(lamp.shadow.autoUpdate, true);
  // No copy clears those before it.
  assert.deepEqual(copies, new Array(6).fill(false));
  assert.equal(target, picture);
  assert.equal(renderer.autoClear, true);

  assert.throws((): void =>
    drawPanorama(renderer, scene, new PanoramaCamera(), true, (): void => {
      if (!lamp.shadow.autoUpdate) throw new Error("lost");
    }), /lost/u);
  assert.equal(lamp.shadow.autoUpdate, true);
  assert.equal(target, picture);
  assert.equal(renderer.autoClear, true);
});
