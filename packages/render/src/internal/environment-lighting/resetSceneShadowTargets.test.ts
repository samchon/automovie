import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import type { IAutoMovieRenderShadowRetirementHost } from "../../scene/lighting/IAutoMovieRenderShadowRetirementHost";
import { resetSceneShadowTargets } from "./resetSceneShadowTargets";

type Host = IAutoMovieRenderFramebufferRenderer & IAutoMovieRenderShadowRetirementHost;

/** Whether a bound target draws one texture, the only kind the host reports back. */
function single(
  target: THREE.WebGLRenderTarget | THREE.WebGLRenderTarget<THREE.Texture[]>,
): target is THREE.WebGLRenderTarget {
  return !Array.isArray(target.texture);
}

/** An in-memory host whose cube depth attachment is the texture `handle`. */
function host(current: THREE.WebGLRenderTarget | null, handle: WebGLTexture, deleted: WebGLTexture[]): Host {
  let bound: THREE.WebGLRenderTarget | null = current;
  const gl: IAutoMovieRenderFramebufferContext = {
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    FRAMEBUFFER: 0x8d40,
    DEPTH_ATTACHMENT: 0x8d00,
    FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE: 0x8cd0,
    FRAMEBUFFER_ATTACHMENT_OBJECT_NAME: 0x8cd1,
    TEXTURE: 0x1702,
    getParameter: (): Int32Array => new Int32Array([0, 0, 4, 4]),
    isEnabled: (): boolean => false,
    getFramebufferAttachmentParameter: (_target: number, _attachment: number, parameter: number): number | WebGLTexture =>
      parameter === 0x8cd0 ? 0x1702 : handle,
    isTexture: (texture: WebGLTexture | null): boolean => texture === handle && !deleted.includes(handle),
    deleteTexture: (texture: WebGLTexture | null): void => {
      if (texture !== null) deleted.push(texture);
    },
  };
  return {
    shadowMap: { enabled: true },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => bound,
    setRenderTarget: (target: THREE.WebGLRenderTarget | THREE.WebGLRenderTarget<THREE.Texture[]> | null): void => {
      bound = target !== null && single(target) ? target : null;
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    setViewport: (): void => {},
    getScissor: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    setScissor: (): void => {},
    getScissorTest: (): boolean => false,
    setScissorTest: (): void => {},
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    resetState: (): void => {},
    getContext: (): IAutoMovieRenderFramebufferContext => gl,
  };
}

function disposals(resources: readonly (THREE.RenderTarget | THREE.Texture)[]): Set<object> {
  const disposed: Set<object> = new Set();
  for (const resource of resources)
    resource.addEventListener("dispose", (): void => {
      disposed.add(resource);
    });
  return disposed;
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

/** A spot with a planar map, depth and VSM pass and a point light with a cube map and depth, as three draws them. */
function shadowed(): IShadowed {
  const scene: THREE.Scene = new THREE.Scene();
  const spot: THREE.SpotLight = new THREE.SpotLight();
  const spotMap: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  const spotDepth: THREE.DepthTexture = new THREE.DepthTexture(4, 4);
  const spotPass: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  spotMap.depthTexture = spotDepth;
  spot.shadow.map = spotMap;
  spot.shadow.mapPass = spotPass;
  const lamp: THREE.PointLight = new THREE.PointLight();
  const lampMap: THREE.WebGLCubeRenderTarget = new THREE.WebGLCubeRenderTarget(4);
  const lampDepth: THREE.DepthTexture = new THREE.DepthTexture(4, 4);
  lampDepth.needsUpdate = true;
  lampMap.depthTexture = lampDepth;
  lamp.shadow.map = lampMap;
  scene.add(spot, lamp, new THREE.AmbientLight());
  return { scene, spot, lamp, spotMap, spotDepth, spotPass, lampMap, lampDepth };
}

describe("resetSceneShadowTargets", (): void => {
  test("disposes every shadow target and depth texture, retires the native cube depth and asks for a redraw", (): void => {
    const { scene, spot, lamp, spotMap, spotDepth, spotPass, lampMap, lampDepth }: IShadowed = shadowed();
    const resources: (THREE.RenderTarget | THREE.Texture)[] = [spotMap, spotDepth, spotPass, lampMap, lampDepth];
    const targets: THREE.RenderTarget[] = [spotMap, spotPass, lampMap];
    const disposed: Set<object> = disposals(resources);
    const handle: WebGLTexture = {};
    const deleted: WebGLTexture[] = [];
    const renderer: Host = host(null, handle, deleted);
    resetSceneShadowTargets(scene, renderer);
    assert.equal(disposed.size, resources.length);
    assert.deepEqual(deleted, [handle]);
    for (const target of targets) assert.equal(target.depthTexture, null);
    for (const shadow of [spot.shadow, lamp.shadow]) {
      assert.deepEqual([shadow.map, shadow.mapPass, shadow.needsUpdate], [null, null, true]);
    }
    assert.equal(renderer.autoMovieShadowRetirement, undefined);
  });

  test("refuses, before changing anything, when the caller's destination is a shadow target or borrows its depth", (): void => {
    const { scene, spot, spotMap: map }: IShadowed = shadowed();
    assert.throws((): void => resetSceneShadowTargets(scene, host(map, {}, [])), /borrowed by the caller's current render destination/u);
    const borrower: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
    borrower.depthTexture = map.depthTexture;
    assert.throws((): void => resetSceneShadowTargets(scene, host(borrower, {}, [])), /borrowed/u);
    assert.equal(spot.shadow.map, map);
    assert.notEqual(map.depthTexture, null);
  });

  test("rethrows an unfinished earlier retirement instead of starting another", (): void => {
    const { scene, spot }: IShadowed = shadowed();
    const renderer: Host = host(null, {}, []);
    const earlier: Error = new Error("earlier retirement failed");
    renderer.autoMovieShadowRetirement = { scene, resources: [], nativeDepth: [], error: earlier };
    assert.throws((): void => resetSceneShadowTargets(scene, renderer), (error: unknown): boolean => error === earlier);
    assert.notEqual(spot.shadow.map, null);
  });
});
