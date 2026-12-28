import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import type { IImageProxy } from "./IImageProxy";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";

function beautyUse(
  id: string,
  angleDeg: number,
  distance: number = 30,
): IImageProxy.IViewSample {
  const rad: number = (angleDeg * Math.PI) / 180;
  return {
    id,
    pass: "beauty",
    projection: "perspective",
    viewDirection: { x: Math.sin(rad), y: 0, z: Math.cos(rad) },
    distance,
  };
}

describe("AutoMovieRenderSceneLayout.planImageProxy and prepareImageProxy (#8764)", (): void => {
  test("refuses one-use loss cases and reduced-mesh dominance with 0 bakes and 0 atlas bytes, admits profitable N/2N reuse", (): void => {
    const baseSource: IImageProxy.ISource = {
      id: "distant-tower",
      sourceDigest: "src-v1",
      materialDigest: "mat-v1",
      lightingDigest: "lit-v1",
      fullTriangles: 4_000,
      reducedTriangles: 800,
      bounds: new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2),
    };
    const atlas: IImageProxy.IAtlasSpec = {
      width: 64,
      height: 64,
      bytesPerPixel: 4,
      maxParallaxAngleDegrees: 8,
      maxScaleRatio: 1.25,
      maxTemporalAngleStepDegrees: 4,
      maxAtlasBytes: 65_536,
    };

    // 1. One-use loss case: must refuse with 0 bake, 0 atlas storage, 0 upload bytes.
    const oneUseMesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial(),
    );
    const oneUseProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original: oneUseMesh,
      source: baseSource,
      uses: [beautyUse("f0", 0)],
      atlas,
    });
    assert.equal(oneUseProxy.admitted, false);
    assert.equal(oneUseProxy.plan.reason, "one-use-unprofitable");
    assert.equal(oneUseProxy.bakeCount, 0);
    assert.equal(oneUseProxy.retainedBytes, 0);
    assert.equal(oneUseProxy.uploadBytes, 0);
    assert.equal(oneUseProxy.proxyMesh, null);
    oneUseProxy.dispose();
    oneUseMesh.geometry.dispose();
    (oneUseMesh.material as THREE.Material).dispose();

    // 2. Reduced-mesh dominance: when #8763 reduced mesh is already cheap (100 tris * 8 = 800)
    // vs bakeWork (4000) + uploadWork + proxyDraw, proxy MUST be refused!
    const reducedWins = AutoMovieRenderSceneLayout.planImageProxy({
      source: { ...baseSource, reducedTriangles: 100 },
      uses: Array.from({ length: 8 }, (_, i) => beautyUse(`f${i}`, i * 0.5)),
      atlas,
    });
    assert.equal(reducedWins.admitted, false);
    assert.equal(reducedWins.reason, "unprofitable-vs-mesh");
    assert.equal(reducedWins.atlasStorageBytes, 0);
    assert.equal(reducedWins.uploadBytes, 0);

    // 3. Profitable N/2N reuse: 1 bake serves all eligible views, strictly cheaper than
    // BOTH full (N*4000) and reduced (N*800) meshes.
    for (const count of [8, 16]) {
      const uses = Array.from({ length: count }, (_, i) =>
        beautyUse(`f${i}`, (i / count) * 6),
      );
      const plan = AutoMovieRenderSceneLayout.planImageProxy({
        source: baseSource,
        uses,
        atlas,
      });
      assert.equal(plan.admitted, true);
      assert.equal(plan.eligibleUses, count);
      assert.ok(plan.proxyTotalWork < plan.bestMeshWork);
      assert.ok(plan.proxyTotalWork < plan.reducedWork);
      assert.ok(plan.proxyTotalWork < plan.fullWork);
      assert.equal(plan.atlasStorageBytes, 64 * 64 * 4);
      assert.equal(plan.uploadBytes, 64 * 64 * 4);
    }
  });

  test("enforces camera angle, parallax, depth, alpha, relighting, temporal continuity, exact passes and edit invalidation through renderScenePass", (): void => {
    const source: IImageProxy.ISource = {
      id: "distant-statue",
      sourceDigest: "src-v1",
      materialDigest: "mat-v1",
      lightingDigest: "lit-v1",
      fullTriangles: 6_000,
      reducedTriangles: 1_200,
      bounds: new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.5),
    };
    const atlas: IImageProxy.IAtlasSpec = {
      width: 64,
      height: 64,
      bytesPerPixel: 4,
      maxParallaxAngleDegrees: 6,
      maxScaleRatio: 1.2,
      maxTemporalAngleStepDegrees: 3,
      maxAtlasBytes: 65_536,
    };

    // Observation-unpreserved rejections in planning (alpha holes, deforming, dynamic relighting).
    for (const override of [
      { hasAlphaHoles: true },
      { deforming: true },
      { dynamicRelighting: true },
      { transparent: true },
    ]) {
      const rejected = AutoMovieRenderSceneLayout.planImageProxy({
        source: { ...source, ...override },
        uses: Array.from({ length: 12 }, (_, i) => beautyUse(`f${i}`, i * 0.2)),
        atlas,
      });
      assert.equal(rejected.admitted, false);
      assert.equal(rejected.reason, "observation-unpreserved");
    }

    // Exact/auxiliary passes never admit proxy in planning.
    const exactPlan = AutoMovieRenderSceneLayout.planImageProxy({
      source,
      uses: [
        { ...beautyUse("s", 0), pass: "shadow" },
        { ...beautyUse("p", 0), pass: "probe" },
        { ...beautyUse("r", 0), pass: "reflection" },
        { ...beautyUse("m", 0), pass: "mask" },
        { ...beautyUse("fl", 0), pass: "flow" },
        { ...beautyUse("c", 0), pass: "collision" },
        { ...beautyUse("ex", 0), pass: "exchange" },
        { ...beautyUse("pano", 0), projection: "panorama" },
      ],
      atlas,
    });
    assert.equal(exactPlan.admitted, false);
    assert.equal(exactPlan.eligibleUses, 0);

    // Live renderScenePass integration test:
    // 1. Prepare BEFORE mounting original into scene to prove dynamic parent tracking & reparenting.
    const scene: THREE.Scene = new THREE.Scene();
    const original: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial({ color: 0x3366cc }),
    );
    original.name = "distant-statue";

    // Genuine source-derived RGBA bake (encoding source material color 0x33, 0x66, 0xcc, 0xff).
    const genuineBake = (width: number, height: number): Uint8Array => {
      const buf: Uint8Array = new Uint8Array(width * height * 4);
      for (let i: number = 0; i < buf.length; i += 4) {
        buf[i] = 0x33;
        buf[i + 1] = 0x66;
        buf[i + 2] = 0xcc;
        buf[i + 3] = 0xff;
      }
      return buf;
    };

    // Missing or malformed bake MUST NEVER synthesize pixels and must retain exact original!
    const missingBakeMesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial(),
    );
    scene.add(missingBakeMesh);
    const noBakeProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original: missingBakeMesh,
      source,
      uses: Array.from({ length: 10 }, (_, i) => beautyUse(`f${i}`, i * 0.4, 30)),
      atlas,
    });
    const badLenProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original: missingBakeMesh,
      source,
      uses: Array.from({ length: 10 }, (_, i) => beautyUse(`f${i}`, i * 0.4, 30)),
      atlas,
      bakePixels: () => new Uint8Array(12), // wrong length
    });
    const probeCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    probeCam.position.set(0, 0, 30);
    probeCam.lookAt(0, 0, 0);
    assert.equal(noBakeProxy.evaluateForView(probeCam, "beauty").useProxy, false);
    assert.equal(noBakeProxy.bakeCount, 0);
    assert.equal(noBakeProxy.retainedBytes, 0);
    assert.equal(badLenProxy.evaluateForView(probeCam, "beauty").useProxy, false);
    assert.equal(badLenProxy.bakeCount, 0);
    assert.equal(badLenProxy.retainedBytes, 0);
    noBakeProxy.dispose();
    badLenProxy.dispose();
    scene.remove(missingBakeMesh);
    missingBakeMesh.geometry.dispose();
    (missingBakeMesh.material as THREE.Material).dispose();

    const proxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original,
      source,
      uses: Array.from({ length: 10 }, (_, i) => beautyUse(`f${i}`, i * 0.4, 30)),
      atlas,
      bakePixels: genuineBake,
    });
    // Mount original AFTER prepareImageProxy to verify late attachment works cleanly!
    const parentGroup: THREE.Group = new THREE.Group();
    parentGroup.position.set(2, 0, 0);
    parentGroup.add(original);
    scene.add(parentGroup);
    try {
      assert.equal(proxy.admitted, true);
      // Lazy bake: 0 bakes and 0 atlas bytes until first admitted beauty draw!
      assert.equal(proxy.bakeCount, 0);
      assert.equal(proxy.retainedBytes, 0);
      assert.ok(proxy.proxyMesh !== null);
      assert.equal(proxy.proxyMesh.visible, false);

      let drawnOriginal: boolean = false;
      let drawnProxy: boolean = false;
      const renderer = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          drawnOriginal = false;
          drawnProxy = false;
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === original) drawnOriginal = true;
            if (obj === proxy.proxyMesh) drawnProxy = true;
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];

      // 1. Admitted beauty view near reference (0 deg, z = +30 relative to parentGroup at x=2):
      //    triggers 1 lazy bake with genuine RGBA bytes, dynamically mounts proxy under parentGroup,
      //    draws proxy quad, restores original visible & proxy hidden afterward!
      const camGood: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camGood.position.set(2, 0, 30);
      camGood.lookAt(2, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camGood, null, "beauty");
      assert.equal(drawnProxy, true);
      assert.equal(drawnOriginal, false);
      assert.strictEqual(proxy.proxyMesh.parent, parentGroup);
      const bakedTex = (proxy.proxyMesh.material as THREE.MeshBasicMaterial).map as THREE.DataTexture;
      assert.deepEqual([...(bakedTex.image.data as Uint8Array).slice(0, 4)], [0x33, 0x66, 0xcc, 0xff]);
      assert.equal(original.visible, true);
      assert.equal(proxy.proxyMesh.visible, false);
      assert.equal(proxy.bakeCount, 1);
      assert.equal(proxy.proxyDraws, 1);
      assert.equal(proxy.retainedBytes, 64 * 64 * 4);
      assert.equal(proxy.peakBytes, 64 * 64 * 4);

      // 2. Second nearby beauty view (2 deg) after reparenting original to a new parentGroup2:
      //    reuses baked atlas (still 1 bake total!) and follows reparenting cleanly.
      const parentGroup2: THREE.Group = new THREE.Group();
      parentGroup2.position.set(-3, 0, 0);
      parentGroup2.add(original);
      scene.add(parentGroup2);
      const rad2: number = (2 * Math.PI) / 180;
      const camNear: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camNear.position.set(-3 + 30 * Math.sin(rad2), 0, 30 * Math.cos(rad2));
      camNear.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camNear, null, "beauty");
      assert.equal(drawnProxy, true);
      assert.equal(drawnOriginal, false);
      assert.strictEqual(proxy.proxyMesh.parent, parentGroup2);
      assert.equal(proxy.bakeCount, 1);
      assert.equal(proxy.proxyDraws, 2);

      // 3. Parallax violation (25 deg > 6 deg): MUST fall back to exact original!
      const rad25: number = (25 * Math.PI) / 180;
      const camSide: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camSide.position.set(-3 + 30 * Math.sin(rad25), 0, 30 * Math.cos(rad25));
      camSide.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camSide, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      // 4. On-axis radial parallax violation (zero direction angle, small distance change
      //    from 30 to 25 within scaleRatio=1.25 but radial front/rear depth magnification
      //    exceeds 0.5%): MUST fall back to exact original!
      const camOnAxisCloser: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camOnAxisCloser.position.set(-3, 0, 25);
      camOnAxisCloser.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camOnAxisCloser, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      // 4b. Camera roll violation (zero direction angle, same distance 30, rolled 5 deg > 0.5 deg):
      //     MUST fall back to exact original!
      const camRolled: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camRolled.position.set(-3, 0, 30);
      camRolled.up.set(Math.sin((5 * Math.PI) / 180), Math.cos((5 * Math.PI) / 180), 0);
      camRolled.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camRolled, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      // 4c. Large depth/scale ratio violation (distance = 10 vs ref 30, ratio 3.0 > 1.2): fallback!
      const camClose: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camClose.position.set(-3, 0, 10);
      camClose.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camClose, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      // 5. Structural pass ("depth") and Panorama camera MUST keep exact original geometry!
      const camGood2: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camGood2.position.set(-3, 0, 30);
      camGood2.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "depth");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
      const panoDecision = proxy.evaluateForView(new PanoramaCamera(), "beauty");
      assert.equal(panoDecision.useProxy, false);

      // 6. Edit / relighting invalidation immediately releases atlas bytes -> 0 retained,
      //    and subsequent beauty view falls back to exact original geometry!
      const invalidated: boolean = proxy.invalidate({
        sourceDigest: "src-v1",
        materialDigest: "mat-v1",
        lightingDigest: "lit-v2-relit",
      });
      assert.equal(invalidated, true);
      assert.equal(proxy.valid, false);
      assert.equal(proxy.retainedBytes, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
    } finally {
      proxy.dispose();
      original.geometry.dispose();
      (original.material as THREE.Material).dispose();
    }
    assert.equal(proxy.retainedBytes, 0);
    assert.equal(original.userData.automovieImageProxy, undefined);
  });
});
