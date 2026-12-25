import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { collectMediumLights } from "./collectMediumLights";
import type { IMediumLight } from "./IMediumLight";

const close = (actual: number | THREE.Vector3 | undefined, expected: readonly number[]): void =>
  assert.ok(
    actual instanceof THREE.Vector3 && actual.toArray().every((value: number, i: number): boolean => Math.abs(value - expected[i]!) < 1e-12),
    `${actual} != ${expected}`,
  );

/** A planar shadow map shaped as three 0.187 WebGLShadowMap allocates it for each filter. */
function planarMap(filter: "pcf" | "vsm" | "basic"): THREE.WebGLRenderTarget {
  const map: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4, filter === "vsm" ? { format: THREE.RGFormat } : {});
  map.depthTexture = new THREE.DepthTexture(4, 4);
  map.depthTexture.compareFunction = filter === "pcf" ? THREE.LessEqualCompare : null;
  return map;
}

describe("collectMediumLights", (): void => {
  test("reads each light's colour times intensity and the direction toward its target", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight(new THREE.Color(0.5, 0.25, 1), 2);
    sun.position.set(0, 10, 0);
    scene.add(sun, sun.target);
    const [read]: IMediumLight[] = collectMediumLights(scene, false);
    assert.equal(read!.kind.type, "directional");
    close(read!.values.uColor, [1, 0.5, 2]);
    close(read!.values.uDirection, [0, -1, 0]);
    assert.equal(read!.shadow, null);
  });

  test("gives a spot its place, its range and the cosines of its half angles, and a point its range", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const spot: THREE.SpotLight = new THREE.SpotLight(0xffffff, 1, 7, Math.PI / 3, 0.5);
    spot.position.set(3, 4, 0);
    spot.target.position.set(3, 0, 0);
    scene.add(spot, spot.target, new THREE.PointLight(0xffffff, 1, 5));
    const [spotRead, pointRead]: IMediumLight[] = collectMediumLights(scene, false);
    assert.equal(spotRead!.kind.type, "spot");
    assert.equal(spotRead!.values.uRange, 7);
    assert.ok(Math.abs(Number(spotRead!.values.uCone) - 0.5) < 1e-12);
    assert.ok(Math.abs(Number(spotRead!.values.uInnerCone) - Math.sqrt(3) / 2) < 1e-12);
    close(spotRead!.values.uPosition, [3, 4, 0]);
    close(spotRead!.values.uDirection, [0, -1, 0]);
    assert.equal(pointRead!.kind.type, "point");
    assert.equal(pointRead!.values.uRange, 5);
  });

  test("spans a panel by its rotated half width and half height and faces it along its rotated -Z", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const panel: THREE.RectAreaLight = new THREE.RectAreaLight(0xffffff, 1, 4, 2);
    panel.rotation.y = Math.PI / 2;
    scene.add(panel);
    const [read]: IMediumLight[] = collectMediumLights(scene, false);
    assert.equal(read!.kind.type, "area");
    close(read!.values.uDirection, [-1, 0, 0]);
    close(read!.values.uAcross, [0, 0, -2]);
    close(read!.values.uUp, [0, 1, 0]);
  });

  test("skips hidden lights, lights under a hidden parent, and objects that are not lights", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const hidden: THREE.PointLight = new THREE.PointLight();
    hidden.visible = false;
    const parent: THREE.Group = new THREE.Group();
    parent.visible = false;
    parent.add(new THREE.PointLight());
    scene.add(hidden, parent, new THREE.Mesh(), new THREE.AmbientLight());
    // An ambient light is a light without a position-dependent term of any kind the march draws.
    assert.deepEqual(collectMediumLights(scene, false), []);
  });

  test("reads a drawn shadow only when shadows are enabled and the light casts one, by its map's kind", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const filters: ("pcf" | "vsm" | "basic")[] = ["pcf", "vsm", "basic"];
    const lights: THREE.SpotLight[] = filters.map((filter: "pcf" | "vsm" | "basic"): THREE.SpotLight => {
      const spot: THREE.SpotLight = new THREE.SpotLight();
      spot.castShadow = true;
      spot.shadow.map = planarMap(filter);
      spot.shadow.bias = -0.002;
      spot.shadow.camera.near = 0.25;
      spot.shadow.camera.far = 40;
      scene.add(spot, spot.target);
      return spot;
    });
    const unmapped: THREE.SpotLight = new THREE.SpotLight();
    unmapped.castShadow = true;
    const uncast: THREE.SpotLight = new THREE.SpotLight();
    uncast.shadow.map = planarMap("pcf");
    scene.add(unmapped, uncast);
    assert.ok(collectMediumLights(scene, false).every((read: IMediumLight): boolean => read.shadow === null));
    const reads: IMediumLight[] = collectMediumLights(scene, true);
    assert.deepEqual(reads.map((read: IMediumLight): string | undefined => read.shadow?.kind), ["pcf", "vsm", "basic", undefined, undefined]);
    const [pcf, vsm, basic] = reads.map((read: IMediumLight): IMediumLight["shadow"] => read.shadow);
    const [pcfMap, vsmMap, basicMap] = lights.map((light: THREE.SpotLight): THREE.RenderTarget | null => light.shadow.map);
    assert.ok(pcf !== null && vsm !== null && basic !== null && pcfMap !== null && vsmMap !== null && basicMap !== null);
    assert.equal(pcf.map, pcfMap.depthTexture);
    assert.equal(vsm.map, vsmMap.texture);
    assert.equal(basic.map, basicMap.depthTexture);
    const [view, ...others] = pcf.views;
    assert.ok(view !== undefined && others.length === 0 && view.matrix.equals(lights[0].shadow.matrix));
    assert.notEqual(view.matrix, lights[0].shadow.matrix);
    assert.deepEqual(view.tile.toArray(), [0, 0, 1, 1]);
    assert.deepEqual([pcf.bias, pcf.near, pcf.far], [-0.002, 0.25, 40]);
  });

  test("reads a point light's depth only from a cube target, by whether it compares", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const cube: THREE.PointLight = new THREE.PointLight();
    cube.castShadow = true;
    cube.position.set(0, 2, 0);
    cube.shadow.map = new THREE.WebGLCubeRenderTarget(4);
    cube.shadow.map.depthTexture = new THREE.DepthTexture(4, 4);
    cube.shadow.map.depthTexture.compareFunction = THREE.LessEqualCompare;
    const flat: THREE.PointLight = new THREE.PointLight();
    flat.castShadow = true;
    flat.shadow.map = planarMap("pcf");
    scene.add(cube, flat);
    const [cubeRead, flatRead]: IMediumLight[] = collectMediumLights(scene, true);
    const shadow: IMediumLight["shadow"] = cubeRead!.shadow;
    assert.ok(shadow !== null);
    assert.equal(shadow.kind, "point");
    assert.equal(shadow.map, cube.shadow.map.depthTexture);
    assert.deepEqual(shadow.views, []);
    close(shadow.position, [0, 2, 0]);
    assert.equal(flatRead!.shadow, null);
    cube.shadow.map.depthTexture.compareFunction = null;
    assert.equal(collectMediumLights(scene, true)[0]!.shadow?.kind, "cube");
  });
});
