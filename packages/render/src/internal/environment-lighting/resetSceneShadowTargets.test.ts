import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { resetSceneShadowTargets } from "./resetSceneShadowTargets";

type Host = Parameters<typeof resetSceneShadowTargets>[1];

function host(current: THREE.WebGLRenderTarget | null): Host {
  return { getRenderTarget: (): THREE.WebGLRenderTarget | null => current };
}

interface IShadowed {
  scene: THREE.Scene;
  spot: THREE.SpotLight;
  lamp: THREE.PointLight;
  spotMap: THREE.WebGLRenderTarget;
  spotDepth: THREE.DepthTexture;
  spotPass: THREE.WebGLRenderTarget;
  lampMap: THREE.WebGLCubeRenderTarget;
  lampDepth: THREE.DepthTexture;
}

/** A hidden spot with a planar map, depth and VSM pass and a point light with a cube map and depth, as three draws them. */
function shadowed(): IShadowed {
  const scene: THREE.Scene = new THREE.Scene();
  const spot: THREE.SpotLight = new THREE.SpotLight();
  spot.visible = false;
  const spotMap: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  const spotDepth: THREE.DepthTexture = new THREE.DepthTexture(4, 4);
  const spotPass: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  spotMap.depthTexture = spotDepth;
  spot.shadow.map = spotMap;
  spot.shadow.mapPass = spotPass;
  const lamp: THREE.PointLight = new THREE.PointLight();
  const lampMap: THREE.WebGLCubeRenderTarget = new THREE.WebGLCubeRenderTarget(4);
  const lampDepth: THREE.DepthTexture = new THREE.DepthTexture(4, 4);
  lampMap.depthTexture = lampDepth;
  lamp.shadow.map = lampMap;
  scene.add(spot, lamp, new THREE.AmbientLight());
  return { scene, spot, lamp, spotMap, spotDepth, spotPass, lampMap, lampDepth };
}

describe("resetSceneShadowTargets", (): void => {
  test("releases every shadow target and depth texture once and asks for a redraw", (): void => {
    const { scene, spot, lamp, spotMap, spotDepth, spotPass, lampMap, lampDepth }: IShadowed = shadowed();
    const resources: (THREE.RenderTarget | THREE.Texture)[] = [spotMap, spotDepth, spotPass, lampMap, lampDepth];
    const released: object[] = [];
    for (const resource of resources)
      resource.addEventListener("dispose", (): void => void released.push(resource));
    resetSceneShadowTargets(scene, host(null));
    assert.equal(released.length, resources.length);
    assert.equal(new Set(released).size, resources.length);
    for (const shadow of [spot.shadow, lamp.shadow])
      assert.deepEqual([shadow.map, shadow.mapPass, shadow.needsUpdate], [null, null, true]);
  });

  test("refuses, before changing anything, when the caller's destination is a shadow target or borrows its depth", (): void => {
    const { scene, spot, spotMap: map }: IShadowed = shadowed();
    assert.throws((): void => resetSceneShadowTargets(scene, host(map)), /borrowed by the caller's current render destination/u);
    const borrower: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
    borrower.depthTexture = map.depthTexture;
    assert.throws((): void => resetSceneShadowTargets(scene, host(borrower)), /borrowed/u);
    assert.equal(spot.shadow.map, map);
    assert.notEqual(map.depthTexture, null);
  });
});
