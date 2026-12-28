import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import type { IImageProxy } from "./IImageProxy";
import { bakeObjectProxyRgba } from "./bakeObjectProxyRgba";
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

      // 5. Structural pass ("depth"), shadow-enabled caster beauty pass, and PanoramaCamera
      //    through real AutoMovieRenderScenePass.render -> drawPanorama MUST keep exact original!
      const camGood2: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      camGood2.position.set(-3, 0, 30);
      camGood2.lookAt(-3, 0, 0);
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "depth");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);

      // Shadow-enabled beauty pass with castShadow=true MUST keep exact original!
      original.castShadow = true;
      const shadowRenderer = {
        ...renderer,
        shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap, needsUpdate: false },
        getRenderTarget: () => null,
        setRenderTarget: () => {},
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      const shadowEnv = {
        image: null,
        background: null,
        intensity: 1,
        rotationDeg: 0,
        exposure: 1,
        toneMapping: "none" as const,
        shadows: { enabled: true, type: "soft" as const },
      };
      AutoMovieRenderScenePass.render(shadowRenderer, scene, camGood2, shadowEnv, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
      original.castShadow = false;

      // Real nested drawPanorama face draws MUST keep exact original on all 6 faces!
      const panoCam: PanoramaCamera = new PanoramaCamera();
      panoCam.position.set(-3, 0, 30);
      let panoFaceCount: number = 0;
      const panoRenderer = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        autoClear: true,
        getRenderTarget: () => null,
        setRenderTarget: () => {},
        getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
          return target.set(0, 0, 640, 320);
        },
        render(renderedScene: THREE.Scene): void {
          if (renderedScene !== scene) return;
          ++panoFaceCount;
          let sawOriginal: boolean = false;
          let sawProxy: boolean = false;
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === original) sawOriginal = true;
            if (obj === proxy.proxyMesh) sawProxy = true;
          });
          assert.equal(sawOriginal, true);
          assert.equal(sawProxy, false);
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(panoRenderer, scene, panoCam, null, "beauty");
      assert.equal(panoFaceCount, 6);

      // 5b. Object transform counterexamples with fixed camera & unchanged digests:
      //     - Rotate original 90 deg about its bounds center -> MUST fall back to original!
      original.rotation.y = Math.PI / 2;
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
      original.rotation.y = 0;

      //     - Scale original 10x (world radius = 15, scaleRatio = 10; or 25x camera inside world sphere) -> fallback!
      original.scale.set(10, 10, 10);
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
      original.scale.set(25, 25, 25);
      AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "beauty");
      assert.equal(drawnOriginal, true);
      assert.equal(drawnProxy, false);
      //     - Anisotropic scale (2,1,1), mirror (-1,1,1), huge scale (1e308) and subnormal scale (1e-310) -> fallback!
      for (const badScale of [
        [2, 1, 1],
        [-1, 1, 1],
        [1e308, 1e308, 1e308],
        [1e-310, 1e-310, 1e-310],
      ] as const) {
        original.scale.set(badScale[0], badScale[1], badScale[2]);
        AutoMovieRenderScenePass.render(renderer, scene, camGood2, null, "beauty");
        assert.equal(drawnOriginal, true);
        assert.equal(drawnProxy, false);
      }
      original.scale.set(1, 1, 1);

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

    // 8. Audit 93 orthographic in-place 1-deg yaw counterexample:
    //    Orthographic bake looking down -Z from eye (0,0,30); yaw camera 1 deg
    //    around Y in place (keeping eye-to-center vector fixed!). Orthographic
    //    rays rotate by 1 deg > 0.5 deg -> MUST fall back to exact original,
    //    while unyawed orthographic view is admitted!
    const orthoScene: THREE.Scene = new THREE.Scene();
    const orthoMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x228844 });
    const orthoObj: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), orthoMat);
    orthoScene.add(orthoObj);
    const orthoUses: IImageProxy.IViewSample[] = Array.from({ length: 8 }, (_, i) => ({
      id: `ortho-${i}`,
      pass: "beauty",
      projection: "orthographic",
      viewDirection: { x: 0, y: 0, z: 1 },
      distance: 30,
    }));
    const orthoProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
      original: orthoObj,
      source: { ...source, id: "ortho-box" },
      uses: orthoUses,
      atlas,
      bakePixels: bakeFromOriginal(orthoObj),
    });
    try {
      const orthoExact: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 200);
      orthoExact.position.set(0, 0, 30);
      orthoExact.lookAt(0, 0, 0);
      assert.equal(orthoProxy.evaluateForView(orthoExact, "beauty").useProxy, true);

      const orthoYawed: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 200);
      orthoYawed.position.set(0, 0, 30);
      orthoYawed.rotation.y = (1 * Math.PI) / 180;
      assert.equal(orthoProxy.evaluateForView(orthoYawed, "beauty").useProxy, false);
    } finally {
      orthoProxy.dispose();
      orthoObj.geometry.dispose();
      orthoMat.dispose();
    }

    // 9. Audit 94 asymmetric red-top / blue-bottom DataTexture UV orientation proof,
    //    translated child coverage, and fail-closed on zero coverage / textured / vertex-colored.
    const asymGroup: THREE.Group = new THREE.Group();
    const topMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const botMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ color: 0x0000ff });
    const halfGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(1.6, 0.8);
    const topMesh: THREE.Mesh = new THREE.Mesh(halfGeo, topMat);
    topMesh.position.set(0, 0.45, 0);
    const botMesh: THREE.Mesh = new THREE.Mesh(halfGeo, botMat);
    botMesh.position.set(0, -0.45, 0);
    asymGroup.add(topMesh, botMesh);
    try {
      const asymBounds: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.2);
      const bakedAsym = bakeObjectProxyRgba(
        asymGroup,
        asymBounds,
        { x: 0, y: 0, z: 1 },
        { x: 0, y: 1, z: 0 },
        32,
        32,
        30,
      );
      assert.ok(bakedAsym !== null);
      // DataTexture.flipY=false maps row (height-1) to PlaneGeometry top (v=1, +Y = red)
      // and row 0 to PlaneGeometry bottom (v=0, -Y = blue).
      const topRowPixel: number = (24 * 32 + 16) * 4;
      const botRowPixel: number = (7 * 32 + 16) * 4;
      assert.equal(bakedAsym[topRowPixel + 3], 255);
      assert.ok(bakedAsym[topRowPixel]! > bakedAsym[topRowPixel + 2]!);
      assert.equal(bakedAsym[botRowPixel + 3], 255);
      assert.ok(bakedAsym[botRowPixel + 2]! > bakedAsym[botRowPixel]!);

      // Zero covered pixels (child mesh translated outside bounds sphere) fails closed with null!
      const farGroup: THREE.Group = new THREE.Group();
      const farMesh: THREE.Mesh = new THREE.Mesh(halfGeo, topMat);
      farMesh.position.set(100, 0, 0);
      farGroup.add(farMesh);
      assert.equal(
        bakeObjectProxyRgba(
          farGroup,
          asymBounds,
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          16,
          16,
          30,
        ),
        null,
      );

      // Textured material and vertex-colored geometry fail closed with null!
      const tex: THREE.DataTexture = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      const texMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ map: tex });
      const texMesh: THREE.Mesh = new THREE.Mesh(halfGeo, texMat);
      assert.equal(
        bakeObjectProxyRgba(texMesh, asymBounds, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, 16, 16, 30),
        null,
      );
      texMat.dispose();
      tex.dispose();

      const coloredGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1);
      coloredGeo.setAttribute(
        "color",
        new THREE.BufferAttribute(new Float32Array(coloredGeo.getAttribute("position").count * 3), 3),
      );
      const coloredMesh: THREE.Mesh = new THREE.Mesh(coloredGeo, topMat);
      assert.equal(
        bakeObjectProxyRgba(coloredMesh, asymBounds, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, 16, 16, 30),
        null,
      );
      coloredGeo.dispose();

      // 10. Audit 95: perspective billboard frustum (R/d vs R/sqrt(d^2-R^2)) and pixel-center UV
      //     extent proof at close d = 2R AND far d = 40R, plus quad-clipping fail-closed and
      //     actual static scene lighting (no synthetic headlight).
      const quadR: number = 1.0;
      const featureSize: number = 1.0; // spans [-0.5, +0.5] on 2R=2 quad -> exact UV [0.25, 0.75]
      const featureGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(featureSize, featureSize);
      const featureMesh: THREE.Mesh = new THREE.Mesh(featureGeo, topMat);
      const unitSphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), quadR);
      try {
        for (const dist of [2 * quadR, 40 * quadR]) {
          const w: number = 64;
          const buf = bakeObjectProxyRgba(
            featureMesh,
            unitSphere,
            { x: 0, y: 0, z: 1 },
            { x: 0, y: 1, z: 0 },
            w,
            w,
            dist,
          );
          assert.ok(buf !== null);
          let minCol: number = w;
          let maxCol: number = -1;
          let minRow: number = w;
          let maxRow: number = -1;
          for (let y: number = 0; y < w; ++y) {
            for (let x: number = 0; x < w; ++x) {
              if (buf[(y * w + x) * 4 + 3]! > 0) {
                if (x < minCol) minCol = x;
                if (x > maxCol) maxCol = x;
                if (y < minRow) minRow = y;
                if (y > maxRow) maxRow = y;
              }
            }
          }
          // UV [0.25, 0.75] on 64px texel centers ((i+0.5)/64) spans exactly cols 16..47 (32 texels = 0.50).
          const coveredU: number = (maxCol - minCol + 1) / w;
          const coveredV: number = (maxRow - minRow + 1) / w;
          assert.ok(Math.abs(coveredU - 0.5) <= 1 / w, `d=${dist} U extent ${coveredU}`);
          assert.ok(Math.abs(coveredV - 0.5) <= 1 / w, `d=${dist} V extent ${coveredV}`);
        }

        // Audit 96: small-feature (R = 0.001, unit scale) AND uniformly scaled (scale = 5) controls:
        // PlaneGeometry diameter MUST match exact 2 * R = 0.002 (never clamped to 0.01) and baked
        // UV extent MUST match the displayed quad without 5x magnification!
        for (const objScale of [1, 5]) {
          const smallR: number = 0.001;
          const smallGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(smallR, smallR);
          const smallMesh: THREE.Mesh = new THREE.Mesh(smallGeo, topMat);
          smallMesh.scale.set(objScale, objScale, objScale);
          const smallScene: THREE.Scene = new THREE.Scene();
          smallScene.add(smallMesh);
          const smallSphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), smallR);
          const smallDist: number = 0.05 * objScale;
          const smallProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
            original: smallMesh,
            source: { ...source, id: `small-${objScale}`, bounds: smallSphere },
            uses: Array.from({ length: 8 }, (_, i) => beautyUse(`sm-${i}`, i * 0.02, 0.05)),
            atlas,
            bakePixels: (w, h) =>
              bakeObjectProxyRgba(
                smallMesh,
                smallSphere,
                { x: 0, y: 0, z: 1 },
                { x: 0, y: 1, z: 0 },
                w,
                h,
                smallDist,
                smallScene,
              ) ?? new Uint8Array(0),
          });
          try {
            assert.equal(smallProxy.admitted, true);
            assert.ok(smallProxy.proxyMesh !== null);
            const planeParams = (smallProxy.proxyMesh.geometry as THREE.PlaneGeometry).parameters;
            assert.ok(Math.abs(planeParams.width - 2 * smallR) <= 1e-12);
            assert.ok(Math.abs(planeParams.height - 2 * smallR) <= 1e-12);
            const smallCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.001, 10);
            smallCam.position.set(0, 0, smallDist);
            smallCam.lookAt(0, 0, 0);
            const dec = smallProxy.evaluateForView(smallCam, "beauty");
            assert.equal(dec.useProxy, true);
            assert.ok(Math.abs(smallProxy.proxyMesh.scale.x - objScale) <= 1e-6);
            const smTex = ((smallProxy.proxyMesh.material as THREE.MeshBasicMaterial)
              .map as THREE.DataTexture).image.data as Uint8Array;
            let smMinC: number = 64;
            let smMaxC: number = -1;
            for (let y: number = 0; y < 64; ++y) {
              for (let x: number = 0; x < 64; ++x) {
                if (smTex[(y * 64 + x) * 4 + 3]! > 0) {
                  if (x < smMinC) smMinC = x;
                  if (x > smMaxC) smMaxC = x;
                }
              }
            }
            const smExtent: number = (smMaxC - smMinC + 1) / 64;
            assert.ok(Math.abs(smExtent - 0.5) <= 1 / 64);
          } finally {
            smallProxy.dispose();
            smallGeo.dispose();
          }
        }

        // Front-protruding child vertex that clips past the 2R billboard quad at close distance fails closed!
        const protrudingGroup: THREE.Group = new THREE.Group();
        const protrudingMesh: THREE.Mesh = new THREE.Mesh(featureGeo, topMat);
        protrudingMesh.position.set(0.5, 0, 0.5);
        protrudingGroup.add(protrudingMesh);
        assert.equal(
          bakeObjectProxyRgba(
            protrudingGroup,
            unitSphere,
            { x: 0, y: 0, z: 1 },
            { x: 0, y: 1, z: 0 },
            32,
            32,
            1.2,
          ),
          null,
        );

        // Actual static scene lighting proof (exact Three.js MeshLambertMaterial RECIPROCAL_PI
        // BRDF vs MeshStandardMaterial PBR refusal — never synthetic headlight):
        const litScene: THREE.Scene = new THREE.Scene();
        const lambertMat: THREE.MeshLambertMaterial = new THREE.MeshLambertMaterial({
          color: 0xffffff,
        });
        const lambertMesh: THREE.Mesh = new THREE.Mesh(featureGeo, lambertMat);
        litScene.add(lambertMesh);
        // Zero lights in scene -> fail closed (no synthetic headlight!).
        assert.equal(
          bakeObjectProxyRgba(lambertMesh, unitSphere, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, 16, 16, 30, litScene),
          null,
        );
        // DirectionalLight from +Z with intensity=1 -> Three.js BRDF_Lambert = RECIPROCAL_PI * color * 1 (~81/255)!
        const frontDirLight: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1);
        frontDirLight.position.set(0, 0, 10);
        litScene.add(frontDirLight);
        const litBuf1 = bakeObjectProxyRgba(
          lambertMesh,
          unitSphere,
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          16,
          16,
          30,
          litScene,
        );
        assert.ok(litBuf1 !== null);
        const centerIdx: number = (8 * 16 + 8) * 4;
        assert.equal(litBuf1[centerIdx], Math.round((1 / Math.PI) * 255));
        assert.equal(litBuf1[centerIdx + 3], 255);
        // Intensity = PI -> exact 255/255.
        frontDirLight.intensity = Math.PI;
        const litBufPi = bakeObjectProxyRgba(
          lambertMesh,
          unitSphere,
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          16,
          16,
          30,
          litScene,
        );
        assert.ok(litBufPi !== null);
        assert.equal(litBufPi[centerIdx], 255);
        // Grazing +X light (N.L = 0 on +Z plane) -> real Lambertian pixel is 0, NOT synthetic!
        frontDirLight.position.set(10, 0, 0);
        const darkBuf = bakeObjectProxyRgba(
          lambertMesh,
          unitSphere,
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          16,
          16,
          30,
          litScene,
        );
        assert.ok(darkBuf !== null);
        assert.equal(darkBuf[centerIdx], 0);
        assert.equal(darkBuf[centerIdx + 3], 255);
        // Lit MeshStandardMaterial under scene lights (GPU dfgLUT + Fresnel (1-F) + GGX) fails closed!
        const pbrMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 1,
          metalness: 0,
        });
        const pbrMesh: THREE.Mesh = new THREE.Mesh(featureGeo, pbrMat);
        assert.equal(
          bakeObjectProxyRgba(pbrMesh, unitSphere, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, 16, 16, 30, litScene),
          null,
        );
        lambertMat.dispose();
        pbrMat.dispose();

        // Sub-millimetre light target rotation (0.0004,0,0 -> 0,0.0004,0 with light at origin = 90 deg!)
        // and light castShadow false -> true MUST both invalidate a live baked proxy!
        for (const mutation of ["tiny-target-rotate", "cast-shadow-toggle"] as const) {
          const dScene: THREE.Scene = new THREE.Scene();
          const dLight: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, Math.PI);
          dLight.position.set(0, 0, 0);
          dLight.target.position.set(0.0004, 0, 0);
          dLight.castShadow = false;
          dScene.add(dLight, dLight.target);
          const dMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ color: 0x3399ff });
          const dMesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), dMat);
          dScene.add(dMesh);
          const dProxy = AutoMovieRenderSceneLayout.prepareImageProxy({
            original: dMesh,
            source: { ...source, id: `digest-${mutation}` },
            uses: Array.from({ length: 8 }, (_, i) => beautyUse(`d${i}`, i * 0.04, 30)),
            atlas,
            bakePixels: (w, h) =>
              bakeObjectProxyRgba(dMesh, source.bounds, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, w, h, 30, dScene) ??
              new Uint8Array(0),
          });
          const dCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
          dCam.position.set(0, 0, 30);
          dCam.lookAt(0, 0, 0);
          let sawDOrig: boolean = false;
          let sawDPrx: boolean = false;
          const dRenderer = {
            shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
            outputColorSpace: THREE.SRGBColorSpace,
            toneMapping: THREE.NoToneMapping,
            toneMappingExposure: 1,
            render(rs: THREE.Scene): void {
              sawDOrig = false;
              sawDPrx = false;
              rs.traverseVisible((o: THREE.Object3D): void => {
                if (o === dMesh) sawDOrig = true;
                if (o === dProxy.proxyMesh) sawDPrx = true;
              });
            },
          } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
          try {
            AutoMovieRenderScenePass.render(dRenderer, dScene, dCam, null, "beauty");
            assert.equal(sawDPrx, true);
            assert.equal(dProxy.retainedBytes, 64 * 64 * 4);
            if (mutation === "tiny-target-rotate") {
              dLight.target.position.set(0, 0.0004, 0);
            } else {
              dLight.castShadow = true;
            }
            AutoMovieRenderScenePass.render(dRenderer, dScene, dCam, null, "beauty");
            assert.equal(dProxy.valid, false);
            assert.equal(dProxy.retainedBytes, 0);
            assert.equal(sawDOrig, true);
            assert.equal(sawDPrx, false);
          } finally {
            dProxy.dispose();
            dMesh.geometry.dispose();
            dMat.dispose();
          }
        }
      } finally {
        featureGeo.dispose();
      }
    } finally {
      halfGeo.dispose();
      topMat.dispose();
      botMat.dispose();
    }
  });
});
