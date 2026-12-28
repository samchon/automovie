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
      maxParallaxAngleDegrees: 0.5,
      maxScaleRatio: 1.25,
      maxTemporalAngleStepDegrees: 0.4,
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
      uses: Array.from({ length: 8 }, (_, i) => beautyUse(`f${i}`, i * 0.05)),
      atlas,
    });
    assert.equal(reducedWins.admitted, false);
    assert.equal(reducedWins.reason, "unprofitable-vs-mesh");
    assert.equal(reducedWins.atlasStorageBytes, 0);
    assert.equal(reducedWins.uploadBytes, 0);

    // 2b. Non-finite cost input (NaN bakeWork) MUST be refused cleanly!
    const nanCost = AutoMovieRenderSceneLayout.planImageProxy({
      source: baseSource,
      uses: Array.from({ length: 8 }, (_, i) => beautyUse(`f${i}`, i * 0.05)),
      atlas: { ...atlas, bakeWork: Number.NaN },
    });
    assert.equal(nanCost.admitted, false);
    assert.equal(nanCost.atlasStorageBytes, 0);

    // 3. Profitable N/2N reuse within <= 0.5 deg canonical orientation policy:
    //    1 bake serves all eligible views, strictly cheaper than BOTH full and reduced meshes.
    for (const count of [8, 16]) {
      const uses = Array.from({ length: count }, (_, i) =>
        beautyUse(`f${i}`, (i / count) * 0.4),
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
      maxParallaxAngleDegrees: 0.5,
      maxScaleRatio: 1.2,
      maxTemporalAngleStepDegrees: 0.4,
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

    // Audit 92: combined yaw 0.4 deg + roll 0.4 deg (~0.566 deg > 0.5 deg) and
    // perspective -> orthographic projection switch MUST be rejected at planning!
    const rad04: number = (0.4 * Math.PI) / 180;
    const coupledPlan = AutoMovieRenderSceneLayout.planImageProxy({
      source,
      uses: [
        beautyUse("ref", 0, 30),
        {
          id: "yaw-plus-roll",
          pass: "beauty",
          projection: "perspective",
          viewDirection: { x: Math.sin(rad04), y: 0, z: Math.cos(rad04) },
          viewUp: {
            x: Math.sin(rad04) * Math.cos(rad04),
            y: Math.cos(rad04),
            z: -Math.sin(rad04) * Math.sin(rad04),
          },
          distance: 30,
        },
        { ...beautyUse("ortho-switch", 0, 30), projection: "orthographic" },
      ],
      atlas,
    });
    assert.equal(coupledPlan.decisions[1]?.useProxy, false);
    assert.equal(coupledPlan.decisions[2]?.useProxy, false);
    assert.equal(coupledPlan.admitted, false);

    // Live renderScenePass integration test:
    // 1. Prepare BEFORE mounting original into scene to prove dynamic parent tracking & reparenting.
    const scene: THREE.Scene = new THREE.Scene();
    const original: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial({ color: 0x3366cc }),
    );
    original.name = "distant-statue";

    // Genuine source-derived RGBA bake reading original's live MeshStandardMaterial color
    // and rasterizing a non-uniform silhouette (opaque colored disc inside transparent border).
    const bakeFromOriginal = (target: THREE.Mesh) => (width: number, height: number): Uint8Array => {
      const mat = target.material as THREE.MeshStandardMaterial;
      const r: number = Math.round(mat.color.r * 255);
      const g: number = Math.round(mat.color.g * 255);
      const b: number = Math.round(mat.color.b * 255);
      const buf: Uint8Array = new Uint8Array(width * height * 4);
      const cx: number = (width - 1) / 2;
      const cy: number = (height - 1) / 2;
      const radSq: number = (Math.min(width, height) * 0.35) ** 2;
      for (let y: number = 0; y < height; ++y) {
        for (let x: number = 0; x < width; ++x) {
          const idx: number = (y * width + x) * 4;
          const inside: boolean = (x - cx) ** 2 + (y - cy) ** 2 <= radSq;
          buf[idx] = inside ? r : 0;
          buf[idx + 1] = inside ? g : 0;
          buf[idx + 2] = inside ? b : 0;
          buf[idx + 3] = inside ? 255 : 0;
        }
      }
      return buf;
    };
    const genuineBake = bakeFromOriginal(original);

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
      uses: Array.from({ length: 10 }, (_, i) => beautyUse(`f${i}`, i * 0.04, 30)),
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
      const texBytes = bakedTex.image.data as Uint8Array;
      // Non-uniform coverage: corner pixel is transparent (0), center pixel matches live material RGB!
      assert.equal(texBytes[3], 0);
      const centerOffset: number = (32 * 64 + 32) * 4;
      const expectedRgb = { r: 0, g: 0, b: 0 };
      (original.material as THREE.MeshStandardMaterial).color.getRGB(
        expectedRgb,
        THREE.LinearSRGBColorSpace,
      );
      assert.deepEqual(
        [...texBytes.slice(centerOffset, centerOffset + 4)],
        [
          Math.round(expectedRgb.r * 255),
          Math.round(expectedRgb.g * 255),
          Math.round(expectedRgb.b * 255),
          255,
        ],
      );
      assert.equal(original.visible, true);
      assert.equal(proxy.proxyMesh.visible, false);
      assert.equal(proxy.bakeCount, 1);
      assert.equal(proxy.proxyDraws, 1);
      assert.equal(proxy.retainedBytes, 64 * 64 * 4);
      assert.equal(proxy.peakBytes, 64 * 64 * 4);

      // 2. Second nearby beauty view (0.2 deg <= 0.5 deg) after reparenting original to parentGroup2
      //    with manual matrixAutoUpdate=false & custom layer: reuses baked atlas (still 1 bake total!),
      //    preserves manual matrix untouched, preserves layer mask, and follows reparenting cleanly.
      const parentGroup2: THREE.Group = new THREE.Group();
      parentGroup2.position.set(-3, 0, 0);
      original.layers.set(2);
      original.matrixAutoUpdate = false;
      const manualMatrix: readonly number[] = [...original.matrix.elements];
      parentGroup2.add(original);
      scene.add(parentGroup2);
      const rad02: number = (0.2 * Math.PI) / 180;
      const camNear: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camNear.layers.set(2);
      camNear.position.set(-3 + 30 * Math.sin(rad02), 0, 30 * Math.cos(rad02));
      camNear.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camNear, null, "beauty");
      assert.equal(drawnProxy, true);
      assert.equal(drawnOriginal, false);
      assert.strictEqual(proxy.proxyMesh.parent, parentGroup2);
      assert.equal(proxy.proxyMesh.layers.mask, original.layers.mask);
      assert.deepEqual([...original.matrix.elements], manualMatrix);
      assert.equal(proxy.bakeCount, 1);
      assert.equal(proxy.proxyDraws, 2);
      original.layers.set(0);
      original.matrixAutoUpdate = true;

      // 2b. Runtime Audit 92 checks: combined yaw 0.4 deg + roll 0.4 deg (~0.566 deg > 0.5 deg)
      //     AND perspective -> orthographic switch MUST reject and draw exact original!
      const camYawRoll: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camYawRoll.position.set(-3 + 30 * Math.sin(rad04), 0, 30 * Math.cos(rad04));
      camYawRoll.up.set(
        Math.sin(rad04) * Math.cos(rad04),
        Math.cos(rad04),
        -Math.sin(rad04) * Math.sin(rad04),
      );
      camYawRoll.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camYawRoll, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      const camOrthoSwitch: THREE.OrthographicCamera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
      camOrthoSwitch.position.set(-3, 0, 30);
      camOrthoSwitch.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camOrthoSwitch, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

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

    // 7. Side-view (+X) orientation & live material change verification:
    //    proxy quad normal MUST face +X (dot > 0.999, never edge-on) and changing
    //    source material RGB produces genuinely different baked RGBA bytes!
    const sideScene: THREE.Scene = new THREE.Scene();
    const sideMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0xcc4422 });
    const sideObj: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), sideMat);
    sideScene.add(sideObj);
    const sideUses: IImageProxy.IViewSample[] = Array.from({ length: 8 }, (_, i) => ({
      id: `sx-${i}`,
      pass: "beauty",
      projection: "perspective",
      viewDirection: { x: 1, y: 0, z: i * 0.0005 },
      distance: 30,
    }));
    const sideProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original: sideObj,
      source: { ...source, id: "side-box" },
      uses: sideUses,
      atlas,
      bakePixels: bakeFromOriginal(sideObj),
    });
    const sideCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    sideCam.position.set(30, 0, 0);
    sideCam.lookAt(0, 0, 0);
    try {
      const res = sideProxy.evaluateForView(sideCam, "beauty");
      assert.equal(res.useProxy, true);
      assert.ok(sideProxy.proxyMesh !== null);
      sideProxy.proxyMesh.updateMatrixWorld(true);
      const quadNormal: THREE.Vector3 = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(sideProxy.proxyMesh.getWorldQuaternion(new THREE.Quaternion()))
        .normalize();
      assert.ok(quadNormal.dot(new THREE.Vector3(1, 0, 0)) > 0.999);
      const sideTex = (sideProxy.proxyMesh.material as THREE.MeshBasicMaterial).map as THREE.DataTexture;
      const cOff: number = (32 * 64 + 32) * 4;
      const sideExpected = { r: 0, g: 0, b: 0 };
      sideMat.color.getRGB(sideExpected, THREE.LinearSRGBColorSpace);
      assert.deepEqual(
        [...(sideTex.image.data as Uint8Array).slice(cOff, cOff + 4)],
        [
          Math.round(sideExpected.r * 255),
          Math.round(sideExpected.g * 255),
          Math.round(sideExpected.b * 255),
          255,
        ],
      );
      // Distinct material colors produce genuinely distinct baked center pixels.
      assert.notDeepEqual(
        [...(sideTex.image.data as Uint8Array).slice(cOff, cOff + 3)],
        [
          Math.round(
            (original.material as THREE.MeshStandardMaterial).color.r * 255,
          ),
          Math.round(
            (original.material as THREE.MeshStandardMaterial).color.g * 255,
          ),
          Math.round(
            (original.material as THREE.MeshStandardMaterial).color.b * 255,
          ),
        ],
      );
    } finally {
      sideProxy.dispose();
      sideObj.geometry.dispose();
      sideMat.dispose();
    }
  });
});
