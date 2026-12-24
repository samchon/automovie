import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRenderTextureTarget } from "@automovie/interface";
import * as THREE from "three";

import { planShadowTextureTarget } from "./planShadowTextureTarget";

/** A shadow with the requested map size and the frame extents of its light kind. */
function spotShadow(width: number, height: number): THREE.SpotLightShadow {
  const light: THREE.SpotLight = new THREE.SpotLight();
  light.shadow.mapSize.set(width, height);
  return light.shadow;
}

function pointShadow(width: number, height: number): THREE.PointLightShadow {
  const light: THREE.PointLight = new THREE.PointLight();
  light.shadow.mapSize.set(width, height);
  return light.shadow;
}

describe("planShadowTextureTarget", (): void => {
  test("plans a planar PCF map at the requested size with a depth texture", (): void => {
    const target: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "key",
      spotShadow(1024, 512),
      false,
      "pcf",
      "map",
      4096,
    );
    assert.equal(target.width, 1024);
    assert.equal(target.height, 512);
    assert.equal(target.faces, 1);
    assert.equal(target.predicted, true);
    assert.deepEqual([...target.formats], ["rgba8"]);
    assert.equal(target.depthTexture, true);
    assert.equal(target.depthBytesPerTexel, 4);
    assert.equal(target.mipmapped, false);
    assert.equal(target.samples, 0);
  });

  test("addresses the target by scope, light and role", (): void => {
    const target: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "key",
      spotShadow(64, 64),
      false,
      "pcf",
      "map",
      4096,
    );
    assert.deepEqual(target.shadow, { scope: "film", light: "key", role: "map" });
    assert.equal(target.owner, 'shadow-target:["film","key","map","planned"]');
  });

  test("plans a VSM map as half-float RG and its blur pass without a depth texture", (): void => {
    const map: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "key",
      spotShadow(256, 256),
      false,
      "vsm",
      "map",
      4096,
    );
    const blur: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "key",
      spotShadow(256, 256),
      false,
      "vsm",
      "blur",
      4096,
    );
    assert.deepEqual([...map.formats], ["rg16f"]);
    assert.deepEqual([...blur.formats], ["rg16f"]);
    assert.equal(map.depthTexture, true);
    assert.equal(blur.depthTexture, false);
    assert.deepEqual(blur.shadow, { scope: "film", light: "key", role: "blur" });
  });

  test("draws a point light's six cube faces at its x edge on both sides", (): void => {
    // three 0.187 WebGLShadowMap.render: a point shadow keeps LightShadow's
    // (1, 1) frame extents and allocates WebGLCubeRenderTarget(mapSize.x).
    const target: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "lamp",
      pointShadow(512, 128),
      true,
      "pcf",
      "map",
      8192,
    );
    assert.equal(target.faces, 6);
    assert.equal(target.width, 512);
    assert.equal(target.height, 512);
  });

  test("clamps each side to the largest texture the host allows", (): void => {
    // Planar: 1024 into 256 gives 256; 100 stays.
    const planar: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "key",
      spotShadow(1024, 100),
      false,
      "pcf",
      "map",
      256,
    );
    assert.equal(planar.width, 256);
    assert.equal(planar.height, 100);
    // Point: the cube edge is limited to floor(300 / 1) = 300 texels.
    const point: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
      "film",
      "lamp",
      pointShadow(512, 512),
      true,
      "pcf",
      "map",
      300,
    );
    assert.equal(point.width, 300);
    assert.equal(point.height, 300);
    // A directional light's orthographic shadow keeps the same (1, 1) extents.
    const directional: THREE.DirectionalLight = new THREE.DirectionalLight();
    directional.shadow.mapSize.set(2048, 512);
    const planarDirectional: IAutoMovieRenderTextureTarget =
      planShadowTextureTarget("film", "sun", directional.shadow, false, "pcf", "map", 1024);
    assert.deepEqual([planarDirectional.width, planarDirectional.height], [1024, 512]);
  });

  test("leaves the light's requested map size untouched", (): void => {
    const shadow: THREE.SpotLightShadow = spotShadow(1024, 1024);
    planShadowTextureTarget("film", "key", shadow, false, "pcf", "map", 128);
    assert.deepEqual(shadow.mapSize.toArray(), [1024, 1024]);
  });
});
