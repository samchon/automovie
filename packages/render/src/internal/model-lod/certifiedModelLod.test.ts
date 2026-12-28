import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { collectModelLodOverrides } from "./collectModelLodOverrides";
import { selectCertifiedModelLod } from "./selectCertifiedModelLod";

/** Build a dense welded planar grid (N x N quads = 2*N*N triangles) with UV/normals. */
function buildDenseGrid(segments: number, size: number = 2): THREE.BufferGeometry {
  const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(
    size,
    size,
    segments,
    segments,
  );
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

describe("AutoMovieRenderSceneLayout.prepareCertifiedModelLod and renderScenePass integration (#8763)", (): void => {
  test("refuses unprofitable single-use sources with 0 retained bytes, shares certified tiers across N/2N meshes and releases cleanly on dispose", (): void => {
    const dense: THREE.BufferGeometry = buildDenseGrid(8, 2); // 128 triangles
    try {
      // One-use loss control: expectedUses=1 < minUses=2 skips reduction cleanly.
      const unprofitable = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
        geometry: dense,
        errors: [0.005, 0.02],
        expectedUses: 1,
        minUses: 2,
      });
      assert.equal(unprofitable.skippedUnprofitable, true);
      assert.equal(unprofitable.certifiedTiers, 0);
      assert.equal(unprofitable.tiers.length, 1);
      assert.equal(unprofitable.retainedBytes, 0);
      assert.equal(unprofitable.peakBytes, 0);
      unprofitable.dispose();

      // Profitable source (N=8 and N=16): one camera-independent preparation serves
      // all occurrences with zero rebuilds across camera-only edits.
      for (const count of [8, 16]) {
        const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
          geometry: dense,
          errors: [0.005, 0.02],
          expectedUses: count,
          minUses: 2,
        });
        assert.equal(lod.skippedUnprofitable, false);
        assert.ok(lod.certifiedTiers >= 1);
        assert.ok(lod.retainedBytes > 0);
        assert.equal(lod.peakBytes, lod.retainedBytes);
        const coarseTier = lod.tiers[lod.tiers.length - 1]!;
        assert.ok(coarseTier.triangles < lod.sourceTriangles);
        assert.ok(coarseTier.certificate?.certified === true);

        const scene: THREE.Scene = new THREE.Scene();
        const meshes: THREE.Mesh[] = [];
        const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
        for (let i: number = 0; i < count; ++i) {
          const mesh: THREE.Mesh = new THREE.Mesh(dense, mat);
          mesh.name = `panel-${i}`;
          mesh.position.set((i - count / 2) * 3, 0, -40);
          lod.attach(mesh, { maxPixelError: 0.5 });
          scene.add(mesh);
          meshes.push(mesh);
        }

        const farCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
          50,
          16 / 9,
          0.1,
          200,
        );
        farCam.position.set(0, 0, 0);
        farCam.lookAt(0, 0, -40);
        const viewport = { width: 1280, height: 720 };

        // Observe real triangle counts through AutoMovieRenderScenePass.render:
        // Beauty draws certified reduced geometry; structural ("depth") draws exact full geometry.
        let beautyTriangles: number = 0;
        let structuralTriangles: number = 0;
        let beautyMeshGeometries: Set<THREE.BufferGeometry> = new Set();
        const makeRenderer = (onDraw: (renderedScene: THREE.Scene) => void) =>
          ({
            shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
            outputColorSpace: THREE.SRGBColorSpace,
            toneMapping: THREE.NoToneMapping,
            toneMappingExposure: 1,
            getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
              return target.set(0, 0, viewport.width, viewport.height);
            },
            render(renderedScene: THREE.Scene): void {
              onDraw(renderedScene);
            },
          }) as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];

        const countSceneTriangles = (s: THREE.Scene): number => {
          let total: number = 0;
          s.traverseVisible((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh && meshes.includes(obj)) {
              const idx = obj.geometry.getIndex();
              total += idx !== null ? Math.floor(idx.count / 3) : 0;
              beautyMeshGeometries.add(obj.geometry);
            }
          });
          return total;
        };

        AutoMovieRenderScenePass.render(
          makeRenderer((s) => {
            beautyTriangles = countSceneTriangles(s);
          }),
          scene,
          farCam,
          null,
          "beauty",
        );
        // All N meshes share the single certified reduced BufferGeometry during beauty!
        assert.equal(beautyTriangles, count * coarseTier.triangles);
        assert.ok(beautyTriangles < count * lod.sourceTriangles);
        assert.equal(beautyMeshGeometries.size, 1);
        assert.strictEqual([...beautyMeshGeometries][0], coarseTier.geometry);
        // Original full geometry is unconditionally restored after renderScenePass returns!
        for (const mesh of meshes) assert.strictEqual(mesh.geometry, dense);

        // Structural pass MUST draw exact full geometry (0 reduced triangles).
        beautyMeshGeometries = new Set();
        AutoMovieRenderScenePass.render(
          makeRenderer((s) => {
            structuralTriangles = countSceneTriangles(s);
          }),
          scene,
          farCam,
          null,
          "depth",
        );
        assert.equal(structuralTriangles, count * lod.sourceTriangles);
        assert.strictEqual([...beautyMeshGeometries][0], dense);

        // Panorama camera through real AutoMovieRenderScenePass.render -> drawPanorama
        // calls draw(faceView) with 6 face cameras: EVERY face MUST keep exact full geometry!
        const pano: PanoramaCamera = new PanoramaCamera();
        pano.position.set(0, 0, 0);
        const panoFaceTriangles: number[] = [];
        const panoRenderer = {
          shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          autoClear: true,
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
            return target.set(0, 0, viewport.width, viewport.height);
          },
          render(renderedScene: THREE.Scene): void {
            if (renderedScene === scene) {
              panoFaceTriangles.push(countSceneTriangles(renderedScene));
            }
          },
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        AutoMovieRenderScenePass.render(panoRenderer, scene, pano, null, "beauty");
        assert.equal(panoFaceTriangles.length, 6);
        for (const tris of panoFaceTriangles) {
          assert.equal(tris, count * lod.sourceTriangles);
        }

        // Shadow-enabled beauty pass: castShadow=true meshes MUST keep exact full geometry
        // (WebGLRenderer renders shadow maps inside the beauty call), while non-caster
        // meshes in the same pass still draw certified reduced geometry!
        meshes[0]!.castShadow = true;
        let casterGeoDuringShadowBeauty: THREE.BufferGeometry | undefined;
        let nonCasterGeoDuringShadowBeauty: THREE.BufferGeometry | undefined;
        const shadowRenderer = {
          shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
            return target.set(0, 0, viewport.width, viewport.height);
          },
          render(): void {
            casterGeoDuringShadowBeauty = meshes[0]!.geometry;
            nonCasterGeoDuringShadowBeauty = meshes[1]!.geometry;
          },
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
        AutoMovieRenderScenePass.render(shadowRenderer, scene, farCam, shadowEnv, "beauty");
        assert.strictEqual(casterGeoDuringShadowBeauty, dense);
        assert.strictEqual(nonCasterGeoDuringShadowBeauty, coarseTier.geometry);
        assert.strictEqual(meshes[1]!.geometry, dense);
        meshes[0]!.castShadow = false;

        // Also check direct collectModelLodOverrides with PanoramaCamera.
        const panoSel = collectModelLodOverrides(scene, pano, viewport, "beauty");
        assert.equal(panoSel.overrides.length, 0);
        assert.equal(panoSel.drawnTriangles, count * lod.sourceTriangles);

        // Disposal drops retainedBytes to 0, drops tier buffer references, and detaches all meshes.
        lod.dispose();
        mat.dispose();
        assert.equal(lod.retainedBytes, 0);
        assert.equal(lod.tiers.length, 1);
        for (const mesh of meshes)
          assert.equal(mesh.userData.automovieCertifiedLod, undefined);
      }
    } finally {
      dense.dispose();
    }
  });

  test("honors meters-to-world scaling, zoom-between-choices, shading/motion/alpha/silhouette limits, excess promotions and preserves camera projection", (): void => {
    const dense: THREE.BufferGeometry = buildDenseGrid(4, 0.4);
    // Add gentle z curvature (~0.28 deg normal change, <= 0.5 deg default policy)
    // so reduced tier has genuine nonzero geometric error and normal deviation.
    const pos = dense.getAttribute("position") as THREE.BufferAttribute;
    for (let i: number = 0; i < pos.count; ++i) {
      const x: number = pos.getX(i);
      const y: number = pos.getY(i);
      pos.setZ(i, 0.0005 * (1 - 25 * x * x) * (1 - 25 * y * y));
    }
    dense.computeVertexNormals();
    dense.computeBoundingBox();
    dense.computeBoundingSphere();

    const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: dense,
      errors: [0.015, 0.03],
      expectedUses: 4,
      minUses: 2,
    });
    try {
      assert.ok(lod.certifiedTiers >= 1);
      const mesh: THREE.Mesh = new THREE.Mesh(dense);
      mesh.name = "curved-panel";
      mesh.position.set(0, 0, -60);
      const viewport = { width: 1280, height: 720 };

      const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      cam.position.set(0, 0, 0);
      cam.lookAt(0, 0, -60);
      // Custom cropped projection matrix must stay bit-for-bit untouched by selection.
      cam.projectionMatrix.makePerspective(-0.08, 0.12, 0.07, -0.05, 0.1, 500);
      const beforeProj: readonly number[] = [...cam.projectionMatrix.elements];

      const farSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.deepEqual([...cam.projectionMatrix.elements], beforeProj);
      assert.ok(farSel.tierIndex >= 1);
      assert.equal(farSel.fallbackToFull, false);

      // Parent non-uniform scale (2,1,1) composed with child Z-rotation 45 deg produces
      // true stretch 2.0 > maxColumnScale=sqrt(2.5), and skewed projection matrices
      // must fall back safely to full geometry.
      const skewCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      skewCam.position.set(0, 0, 0);
      skewCam.lookAt(0, 0, -60);
      skewCam.projectionMatrix.elements[4] = 0.25; // XY skew
      const skewSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: skewCam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.equal(skewSel.tierIndex, 0);
      assert.equal(skewSel.fallbackToFull, true);

      const scaledParent: THREE.Group = new THREE.Group();
      scaledParent.scale.set(2, 1, 1);
      mesh.rotation.z = Math.PI / 4;
      scaledParent.add(mesh);
      const shearSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      // Certified under conservative operator norm >= 2.0 (or falls back safely if over limit).
      if (!shearSel.fallbackToFull && shearSel.projectedCertificate !== null) {
        assert.ok(shearSel.projectedCertificate.pixelError <= 0.5);
      }
      scaledParent.remove(mesh);
      mesh.rotation.z = 0;

      // Meters-to-world scaling: scaling mesh by 50x amplifies local geometric error by 50x,
      // forcing fallback to full when projected error exceeds 0.5 px.
      mesh.scale.set(50, 50, 50);
      const scaledSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.equal(scaledSel.tierIndex, 0);
      assert.equal(scaledSel.fallbackToFull, true);
      mesh.scale.set(1, 1, 1);

      // Zoom between choices: nextCamera zoomed close forces full geometry before next choice.
      const zoomedCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(10, 16 / 9, 0.1, 500);
      zoomedCam.position.set(0, 0, -2);
      zoomedCam.lookAt(0, 0, -60);
      const zoomSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5, nextCamera: zoomedCam },
      });
      assert.equal(zoomSel.tierIndex, 0);
      assert.equal(zoomSel.fallbackToFull, true);

      // Alpha holes, silhouette change, tight shading normal limit, large deformation margin
      // and non-beauty passes ALL fall back to full geometry.
      for (const opts of [
        { maxPixelError: 0.5, hasAlphaHoles: true },
        { maxPixelError: 0.5, silhouetteOwnershipChanged: true },
        { maxPixelError: 0.5, maxNormalAngleDegrees: 0.0001 },
        { maxPixelError: 0.5, deformationMargin: 1.0 },
        { maxPixelError: 0.5, requireExact: true },
      ]) {
        const res = selectCertifiedModelLod({
          lod,
          mesh,
          camera: cam,
          viewport,
          pass: "beauty",
          options: opts,
        });
        assert.equal(res.tierIndex, 0);
        assert.equal(res.fallbackToFull, true);
      }

      // Excess simultaneous promotions: when budget is 0 and held coarse tier violates
      // the close view's pixel bound, MUST fall back safely to full (tier 0) with finding.
      const closeCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      closeCam.position.set(0, 0, -58);
      closeCam.lookAt(0, 0, -60);
      const promoBudget = { remaining: 0 };
      const cappedSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: closeCam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5, previousTier: farSel.tierIndex },
        promotionBudget: promoBudget,
      });
      assert.equal(cappedSel.tierIndex, 0);
      assert.equal(cappedSel.fallbackToFull, true);
      assert.equal(cappedSel.findings[0]?.code, "lod-promotion-budget-fallback-full");
    } finally {
      lod.dispose();
      dense.dispose();
    }

    // Per-vertex color preservation guard: a planar mesh with an interior vertex-color
    // stripe whose colors cannot be linearly interpolated after removing interior vertices
    // MUST retain full geometry (0 reduced tiers admitted).
    const painted: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const paintedPos = painted.getAttribute("position") as THREE.BufferAttribute;
    const colors: Float32Array = new Float32Array(paintedPos.count * 3);
    for (let i: number = 0; i < paintedPos.count; ++i) {
      const isCenter: boolean =
        Math.abs(paintedPos.getX(i)) < 0.01 && Math.abs(paintedPos.getY(i)) < 0.01;
      colors[i * 3] = isCenter ? 1 : 0;
      colors[i * 3 + 1] = 0;
      colors[i * 3 + 2] = isCenter ? 0 : 1;
    }
    painted.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const paintedLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: painted,
      errors: [0.02],
      expectedUses: 8,
      minUses: 2,
    });
    try {
      assert.equal(paintedLod.certifiedTiers, 0);
      assert.equal(paintedLod.tiers.length, 1);
      assert.equal(paintedLod.retainedBytes, 0);
    } finally {
      paintedLod.dispose();
      painted.dispose();
    }

    // Uint8 normalized color preservation: normalized Uint8Array 255 stays normalized Uint8Array 255.
    const uint8Colored: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const u8Count: number = uint8Colored.getAttribute("position").count;
    const u8Colors: Uint8Array = new Uint8Array(u8Count * 3).fill(255);
    uint8Colored.setAttribute("color", new THREE.BufferAttribute(u8Colors, 3, true));
    const u8Lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: uint8Colored,
      errors: [0.02],
      expectedUses: 4,
      minUses: 2,
    });
    try {
      assert.ok(u8Lod.certifiedTiers >= 1);
      const reducedColor = u8Lod.tiers[1]!.geometry.getAttribute("color") as THREE.BufferAttribute;
      assert.ok(reducedColor.array instanceof Uint8Array);
      assert.equal(reducedColor.normalized, true);
      assert.equal(reducedColor.array[0], 255);
      assert.equal(reducedColor.getX(0), 1);
    } finally {
      u8Lod.dispose();
      uint8Colored.dispose();
    }

    // Reject mismatched/translated authored buffer, grouped/drawRange/extra-attribute geometries,
    // mismatched attached meshes, and transparent/shader materials.
    const base: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const translatedAuthored: THREE.BufferGeometry = buildDenseGrid(1, 2);
    translatedAuthored.translate(10, 0, 0);
    const badAuthoredLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: base,
      errors: [],
      expectedUses: 4,
      authoredTiers: [
        {
          geometry: translatedAuthored,
          reduced: { vertices: [0, 4, 20, 24], indices: [0, 2, 1, 2, 3, 1] },
          error: 0.01,
        },
      ],
    });
    assert.equal(badAuthoredLod.certifiedTiers, 0);
    badAuthoredLod.dispose();
    translatedAuthored.dispose();

    const grouped: THREE.BufferGeometry = buildDenseGrid(4, 2);
    grouped.addGroup(0, 6, 0);
    const groupedLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: grouped,
      errors: [0.02],
      expectedUses: 4,
    });
    assert.equal(groupedLod.reductionAttempts, 0);
    assert.equal(groupedLod.certifiedTiers, 0);
    groupedLod.dispose();
    grouped.dispose();

    const extraAttr: THREE.BufferGeometry = buildDenseGrid(4, 2);
    extraAttr.setAttribute(
      "tangent",
      new THREE.BufferAttribute(new Float32Array(extraAttr.getAttribute("position").count * 4), 4),
    );
    const extraAttrLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: extraAttr,
      errors: [0.02],
      expectedUses: 4,
    });
    assert.equal(extraAttrLod.reductionAttempts, 0);
    extraAttrLod.dispose();
    extraAttr.dispose();

    const okLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: base,
      errors: [0.02],
      expectedUses: 4,
    });
    const otherGeo: THREE.BufferGeometry = buildDenseGrid(2, 2);
    const wrongMesh: THREE.Mesh = new THREE.Mesh(otherGeo, new THREE.MeshStandardMaterial());
    const transMesh: THREE.Mesh = new THREE.Mesh(
      base,
      new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }),
    );
    const camTest: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camTest.position.set(0, 0, 40);
    camTest.lookAt(0, 0, 0);
    try {
      okLod.attach(wrongMesh);
      assert.equal(wrongMesh.userData.automovieCertifiedLod, undefined);
      const wrongSel = selectCertifiedModelLod({
        lod: okLod,
        mesh: wrongMesh,
        camera: camTest,
        viewport: { width: 1280, height: 720 },
        pass: "beauty",
      });
      assert.equal(wrongSel.tierIndex, 0);
      assert.equal(wrongSel.fallbackToFull, true);

      const transSel = selectCertifiedModelLod({
        lod: okLod,
        mesh: transMesh,
        camera: camTest,
        viewport: { width: 1280, height: 720 },
        pass: "beauty",
      });
      assert.equal(transSel.tierIndex, 0);
      assert.equal(transSel.fallbackToFull, true);
    } finally {
      okLod.dispose();
      base.dispose();
      otherGeo.dispose();
      (wrongMesh.material as THREE.Material).dispose();
      (transMesh.material as THREE.Material).dispose();
    }
  });
});
