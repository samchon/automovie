import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { drawBeautyScene } from "./drawBeautyScene";

test("a beauty picture walks its scene once for all of its stages", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  let visits: number = 0;
  Object.defineProperty(group, "visible", {
    get: (): boolean => {
      ++visits;
      return true;
    },
  });
  scene.add(group.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())));
  // A target with samples lets the masked edges look for their surfaces too.
  scene.background = new THREE.Color(0x000000);
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  let pictures: number = 0;
  const renderer = {
    getRenderTarget: (): THREE.WebGLRenderTarget => target,
    render: (): void => void ++pictures,
  };
  drawBeautyScene(renderer, scene, new THREE.PerspectiveCamera());
  assert.equal(pictures, 1);
  assert.equal(visits, 1);
});
