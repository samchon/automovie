import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { buildPopulation } from "../formation-instancing/buildPopulation";
import { preparePopulationView } from "../formation-instancing/preparePopulationView";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { createModel } from "../test/engine/createModel";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";
import { planConservativeVisibility } from "./planConservativeVisibility";
import { withScopedVisibility } from "./withScopedVisibility";

describe("planConservativeVisibility and withScopedVisibility (#8762)", (): void => {
  test("never drops far visible large geometry in telephoto, orthographic, cropped, near-crossing or deformed views and keeps camera projection unchanged", (): void => {
    // 200 m tower standing 5 km away in a narrow 10-degree telephoto lens (far = 10 km):
    // distance-only culling would drop it, conservative frustum visibility keeps it visible.
    const telephoto: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(10, 16 / 9, 0.5, 10_000);
    telephoto.position.set(0, 50, 0);
    telephoto.lookAt(0, 50, -5_000);
    const farTower: IConservativeVisibilityPlan.ICandidate = {
      id: "tower-5km",
      bounds: new THREE.Sphere(new THREE.Vector3(0, 100, -5_000), 120),
    };
    const nearCross: IConservativeVisibilityPlan.ICandidate = {
      id: "near-crossing",
      bounds: new THREE.Sphere(new THREE.Vector3(0, 50, -0.2), 0.6),
    };
    const deformed: IConservativeVisibilityPlan.ICandidate = {
      id: "deforming-edge",
      bounds: new THREE.Sphere(new THREE.Vector3(900, 50, -5_000), 1),
      deformationPadding: 150,
    };
    const unknown: IConservativeVisibilityPlan.ICandidate = {
      id: "unknown-bounds",
      bounds: null,
      castShadow: true,
    };
    const nonFinite: IConservativeVisibilityPlan.ICandidate = {
      id: "non-finite-bounds",
      bounds: new THREE.Sphere(new THREE.Vector3(0, 0, -5), Infinity),
    };
    const behindCaster: IConservativeVisibilityPlan.ICandidate = {
      id: "off-camera-caster",
      bounds: new THREE.Sphere(new THREE.Vector3(0, 50, 100), 2),
      castShadow: true,
    };
    const behindPlain: IConservativeVisibilityPlan.ICandidate = {
      id: "off-camera-plain",
      bounds: new THREE.Sphere(new THREE.Vector3(0, 50, 100), 2),
      castShadow: false,
    };

    const plan = planConservativeVisibility(telephoto, "beauty", [
      farTower,
      nearCross,
      deformed,
      unknown,
      nonFinite,
      behindCaster,
      behindPlain,
    ]);
    assert.deepEqual(
      plan.decisions.map(({ id, beauty, shadow, reason }) => [id, beauty, shadow, reason]),
      [
        ["tower-5km", true, false, "in-view"],
        ["near-crossing", true, false, "in-view"],
        ["deforming-edge", true, false, "in-view"],
        ["unknown-bounds", true, true, "unknown-bounds"],
        ["non-finite-bounds", true, false, "unknown-bounds"],
        ["off-camera-caster", false, true, "shadow-only"],
        ["off-camera-plain", false, false, "outside-frustum"],
      ],
    );
    assert.equal(plan.beautyVisible, 5);
    assert.equal(plan.shadowOnly, 1);
    assert.equal(plan.culled, 1);

    // Custom cropped projectionMatrix (makePerspective) must stay bit-for-bit unchanged
    // AND a moved parent above the camera must shift the world frustum accurately.
    const rigParent: THREE.Group = new THREE.Group();
    const cropped: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.5, 500);
    // Asymmetric right-half crop written directly to projectionMatrix (no updateProjectionMatrix!).
    cropped.projectionMatrix.makePerspective(0.05, 0.5, 0.5, -0.5, 0.5, 500);
    const savedProjection: number[] = [...cropped.projectionMatrix.elements];
    rigParent.add(cropped);
    rigParent.position.set(100, 0, 0);
    const cropPlan = planConservativeVisibility(cropped, "beauty", [
      // At world x = 105, z = -10: inside the right-half crop under moved parent at x = 100.
      { id: "in-right-crop", bounds: new THREE.Sphere(new THREE.Vector3(105, 0, -10), 0.5) },
      // At world x = 95, z = -10: on the left side excluded by the right-half crop.
      { id: "left-of-crop", bounds: new THREE.Sphere(new THREE.Vector3(95, 0, -10), 0.5) },
    ]);
    assert.deepEqual([...cropped.projectionMatrix.elements], savedProjection);
    assert.deepEqual(
      cropPlan.decisions.map(({ id, beauty }) => [id, beauty]),
      [["in-right-crop", true], ["left-of-crop", false]],
    );
    // preparePopulationView must also keep custom cropped projectionMatrix unchanged.
    preparePopulationView(cropped, 720);
    assert.deepEqual([...cropped.projectionMatrix.elements], savedProjection);

    // Orthographic camera keeps far-depth objects inside its volume.
    const ortho: THREE.OrthographicCamera = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 10_000);
    ortho.position.set(0, 0, 0);
    ortho.lookAt(0, 0, -100);
    const orthoPlan = planConservativeVisibility(ortho, "beauty", [
      { id: "far-ortho", bounds: new THREE.Box3(new THREE.Vector3(-10, -10, -8_000), new THREE.Vector3(10, 10, -7_900)) },
      { id: "side-out", bounds: new THREE.Box3(new THREE.Vector3(200, -10, -10), new THREE.Vector3(210, 10, -5)) },
    ]);
    assert.deepEqual(
      orthoPlan.decisions.map(({ id, beauty }) => [id, beauty]),
      [["far-ortho", true], ["side-out", false]],
    );

    // Panorama, probe and reflection passes keep all candidates conservatively visible.
    const panorama = new PanoramaCamera();
    for (const [cam, pass] of [
      [panorama, "beauty"],
      [telephoto, "probe"],
      [telephoto, "reflection"],
    ] as const) {
      const fullPlan = planConservativeVisibility(cam, pass, [behindCaster, behindPlain]);
      assert.ok(fullPlan.decisions.every(({ beauty, reason }) => beauty && reason === "pass-requires-all"));
    }
  });

  test("refuses incomplete opaque occlusion, restores scoped visibility on failure, and shows hidden populations to a second view through public renderScenePass", (): void => {
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    cam.position.set(0, 0, 5);
    cam.lookAt(0, 0, 0);
    const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
    const plan = planConservativeVisibility(cam, "beauty", [
      { id: "alpha-hole", bounds: box, opaqueOcclusion: { completeCoverage: false, conservativeDepth: true } },
      { id: "depth-unproved", bounds: box, opaqueOcclusion: { completeCoverage: true, conservativeDepth: false } },
      { id: "certified-occluded", bounds: box, castShadow: true, opaqueOcclusion: { completeCoverage: true, conservativeDepth: true } },
    ]);
    assert.deepEqual(
      plan.decisions.map(({ id, beauty, shadow, reason }) => [id, beauty, shadow, reason]),
      [
        ["alpha-hole", true, false, "in-view"],
        ["depth-unproved", true, false, "in-view"],
        ["certified-occluded", false, true, "occluded"],
      ],
    );

    // Scoped visibility restores exact prior visible & frustumCulled on normal return and on throw.
    for (const count of [8, 16]) {
      const objects: THREE.Mesh[] = Array.from({ length: count }, (_, i) => {
        const mesh = new THREE.Mesh();
        mesh.visible = i % 2 === 0;
        mesh.frustumCulled = i % 3 === 0;
        return mesh;
      });
      const prior = objects.map((m) => [m.visible, m.frustumCulled]);
      const overrides = objects.map((object) => ({ object, visible: true, frustumCulled: false }));
      withScopedVisibility(overrides, (): void => {
        assert.ok(objects.every((m) => m.visible && !m.frustumCulled));
      });
      assert.deepEqual(objects.map((m) => [m.visible, m.frustumCulled]), prior);

      assert.throws(() => {
        withScopedVisibility(overrides, (): void => {
          assert.ok(objects.every((m) => m.visible));
          throw new Error("draw failed");
        });
      }, /draw failed/);
      assert.deepEqual(objects.map((m) => [m.visible, m.frustumCulled]), prior);
    }

    // Real public consumer test via AutoMovieRenderScenePass.render:
    // Camera A looks away so population chunk is hidden (visible === false).
    // Rendering the same scene through second view Camera B sees the population visible,
    // and after renderScenePass returns, Camera A's hidden visibility is restored intact.
    const compiled = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([["box", 0.5]]),
      population: {
        id: "crates",
        model: "box",
        count: 1,
        anchor: { x: 0, y: 0, z: -10 },
        facingDeg: 0,
        seed: 7,
        layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 2, z: 2 } },
        variation: { scale: { min: 1, max: 1 }, traits: [], palette: ["#ffffff"] },
      },
    });
    const runtimeModel = compiled.prototypes[0]!.lod[0]!.runtimeModel;
    const built = buildPopulation({
      population: compiled,
      models: new Map([[runtimeModel, { ...createModel(null), id: runtimeModel }]]),
    });
    assert.ok(built.success);
    try {
      const scene = new THREE.Scene();
      scene.add(built.value.object);
      const [mesh] = built.value.object.children as THREE.InstancedMesh[];
      const cameraA = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      cameraA.rotation.y = Math.PI;
      built.value.update(cameraA, 720);
      assert.equal(mesh!.visible, false);

      const cameraB = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      cameraB.position.set(0, 0, 0);
      cameraB.lookAt(0, 0, -10);
      let visibleDuringSecondView: boolean = false;
      const renderer = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === mesh) visibleDuringSecondView = true;
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(renderer, scene, cameraB, null, "beauty");
      assert.equal(visibleDuringSecondView, true);
      assert.equal(mesh!.visible, false);
    } finally {
      built.value.dispose();
    }

    // Two identical population roots mounted separately in the same scene must
    // use real batch identity (never colliding by string name):
    // 1. Copy A visible must not suppress overrides for hidden Copy B.
    // 2. When both Copy A and Copy B are hidden, second view restores BOTH and
    //    returns both to hidden afterward.
    const builtA = buildPopulation({
      population: compiled,
      models: new Map([[runtimeModel, { ...createModel(null), id: runtimeModel }]]),
    });
    const builtB = buildPopulation({
      population: compiled,
      models: new Map([[runtimeModel, { ...createModel(null), id: runtimeModel }]]),
    });
    assert.ok(builtA.success && builtB.success);
    try {
      const twinScene = new THREE.Scene();
      twinScene.add(builtA.value.object);
      twinScene.add(builtB.value.object);
      const [meshA] = builtA.value.object.children as THREE.InstancedMesh[];
      const [meshB] = builtB.value.object.children as THREE.InstancedMesh[];
      assert.equal(meshA!.name, meshB!.name);

      const camForward = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      camForward.position.set(0, 0, 0);
      camForward.lookAt(0, 0, -10);
      const camAway = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      camAway.rotation.y = Math.PI;

      // Case 1: Copy A visible, Copy B hidden -> Copy B must still become visible for camForward.
      builtA.value.update(camForward, 720);
      builtB.value.update(camAway, 720);
      assert.equal(meshA!.visible, true);
      assert.equal(meshB!.visible, false);
      const seenCase1: Set<THREE.Object3D> = new Set();
      const twinRenderer = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === meshA || obj === meshB) seenCase1.add(obj);
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(twinRenderer, twinScene, camForward, null, "beauty");
      assert.equal(seenCase1.has(meshA!), true);
      assert.equal(seenCase1.has(meshB!), true);
      assert.equal(meshA!.visible, true);
      assert.equal(meshB!.visible, false);

      // Case 2: Both Copy A and Copy B hidden -> BOTH must be restored for camForward,
      // and both returned to hidden afterward.
      builtA.value.update(camAway, 720);
      builtB.value.update(camAway, 720);
      assert.equal(meshA!.visible, false);
      assert.equal(meshB!.visible, false);
      const seenCase2: Set<THREE.Object3D> = new Set();
      const twinRenderer2 = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === meshA || obj === meshB) seenCase2.add(obj);
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(twinRenderer2, twinScene, camForward, null, "beauty");
      assert.equal(seenCase2.has(meshA!), true);
      assert.equal(seenCase2.has(meshB!), true);
      assert.equal(meshA!.visible, false);
      assert.equal(meshB!.visible, false);
    } finally {
      builtA.value.dispose();
      builtB.value.dispose();
    }
  });

  test("applies conservative visibility to ordinary occurrences across beauty, structural, reflection and panorama passes with nonempty comparison against unindexed reference", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const sharedMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2, 2, 2);

    const visibleHouse: THREE.Mesh = new THREE.Mesh(boxGeo, sharedMat);
    visibleHouse.name = "house/in-view";
    visibleHouse.position.set(0, 0, -15);
    visibleHouse.castShadow = true;

    const behindNonCaster: THREE.Mesh = new THREE.Mesh(boxGeo, sharedMat);
    behindNonCaster.name = "house/behind-non-caster";
    behindNonCaster.position.set(0, 0, 25);
    behindNonCaster.castShadow = false;

    const behindCaster: THREE.Mesh = new THREE.Mesh(boxGeo, sharedMat);
    behindCaster.name = "house/behind-caster";
    behindCaster.position.set(0, 0, 20);
    behindCaster.castShadow = true;

    const occludedNonCaster: THREE.Mesh = new THREE.Mesh(boxGeo, sharedMat);
    occludedNonCaster.name = "house/occluded-certified";
    occludedNonCaster.position.set(0, 0, -20);
    occludedNonCaster.castShadow = false;
    occludedNonCaster.userData.automovieOpaqueOcclusion = {
      completeCoverage: true,
      conservativeDepth: true,
    };

    const partialOccluded: THREE.Mesh = new THREE.Mesh(boxGeo, sharedMat);
    partialOccluded.name = "house/occluded-partial";
    partialOccluded.position.set(2, 0, -20);
    partialOccluded.castShadow = false;
    partialOccluded.userData.automovieOpaqueOcclusion = {
      completeCoverage: true,
      conservativeDepth: false,
    };

    scene.add(
      visibleHouse,
      behindNonCaster,
      behindCaster,
      occludedNonCaster,
      partialOccluded,
    );

    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(0, 0, 0);
    cam.lookAt(0, 0, -15);

    const reflectionPass: IAutoMovieRenderPass = {
      ...BEAUTY_PASS,
      id: "reflection",
      label: "Reflection",
    };

    const observePass = (
      pass: string,
      viewCam: THREE.Camera = cam,
    ): Set<string> => {
      const seen: Set<string> = new Set();
      const renderer = {
        shadowMap: { enabled: true, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh) seen.add(obj.name);
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(
        renderer,
        scene,
        viewCam,
        null,
        pass,
        undefined,
        pass === "reflection" ? [reflectionPass] : undefined,
      );
      return seen;
    };

    try {
      // Unindexed reference has all 5 ordinary occurrences visible.
      const unindexedCount: number = 5;

      // 1. Beauty pass: omits behindNonCaster and certified occludedNonCaster;
      //    keeps visibleHouse, partialOccluded, and off-camera behindCaster (for WebGLShadowMap).
      const beautySeen = observePass("beauty");
      assert.ok(beautySeen.size < unindexedCount);
      assert.equal(beautySeen.has("house/in-view"), true);
      assert.equal(beautySeen.has("house/occluded-partial"), true);
      assert.equal(beautySeen.has("house/behind-caster"), true);
      assert.equal(beautySeen.has("house/behind-non-caster"), false);
      assert.equal(beautySeen.has("house/occluded-certified"), false);
      // All prior visibilities restored after pass returns!
      assert.equal(behindNonCaster.visible, true);
      assert.equal(occludedNonCaster.visible, true);

      // 2. Structural pass ("depth"): keeps occludedNonCaster (beauty-only occlusion),
      //    omits behindNonCaster, keeps behindCaster and visibleHouse.
      const depthSeen = observePass("depth");
      assert.equal(depthSeen.has("house/in-view"), true);
      assert.equal(depthSeen.has("house/occluded-certified"), true);
      assert.equal(depthSeen.has("house/behind-non-caster"), false);
      assert.equal(behindNonCaster.visible, true);

      // 3. Reflection pass: unknown reflection reach preserves ALL 5 ordinary occurrences!
      const reflectionSeen = observePass("reflection");
      assert.equal(reflectionSeen.size, unindexedCount);
      assert.equal(reflectionSeen.has("house/behind-non-caster"), true);
      assert.equal(reflectionSeen.has("house/occluded-certified"), true);
    } finally {
      boxGeo.dispose();
      sharedMat.dispose();
    }
  });

  test("preserves descendants of off-camera parent meshes, InstancedMesh, BatchedMesh, frustumCulled=false, displacement/custom shaders, hidden parents and restores on throw", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    assert.equal(boxGeo.boundingSphere, null);

    // 1. Non-caster Mesh parent at (100,0,-5) with centered child at local (-100,0,0) -> world (0,0,-5)
    //    plus a shadow-casting child: parent MUST stay visible so WebGLRenderer visits descendants.
    const offCameraParent: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    offCameraParent.name = "parent/off-camera";
    offCameraParent.position.set(100, 0, -5);
    offCameraParent.castShadow = false;
    const centeredChild: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    centeredChild.name = "child/centered-in-view";
    centeredChild.position.set(-100, 0, 0);
    centeredChild.castShadow = true;
    offCameraParent.add(centeredChild);
    scene.add(offCameraParent);

    // 2. Non-population InstancedMesh at (100,0,-5) whose instance matrix places its instance
    //    at local (-100,0,0) -> world (0,0,-5): must NOT be culled against base geometry.
    const instanced: THREE.InstancedMesh = new THREE.InstancedMesh(boxGeo, mat, 1);
    instanced.name = "instanced/offset-in-view";
    instanced.position.set(100, 0, -5);
    instanced.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-100, 0, 0));
    instanced.instanceMatrix.needsUpdate = true;
    scene.add(instanced);

    // 3. BatchedMesh at (100,0,-5): treated as unknown bounds, never culled.
    const batched: THREE.BatchedMesh = new THREE.BatchedMesh(1, 32, 64, mat);
    batched.name = "batched/off-camera-root";
    batched.position.set(100, 0, -5);
    scene.add(batched);

    // 4. Explicit frustumCulled=false off-camera mesh: must stay visible AND keep frustumCulled=false.
    const unculled: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    unculled.name = "mesh/frustum-culled-false";
    unculled.position.set(100, 0, -5);
    unculled.frustumCulled = false;
    unculled.castShadow = false;
    scene.add(unculled);

    // 5. Off-camera mesh with GPU displacementMap and one with custom ShaderMaterial: unknown bounds.
    const dispTex: THREE.DataTexture = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    const dispMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      displacementMap: dispTex,
    });
    const displacedMesh: THREE.Mesh = new THREE.Mesh(boxGeo, dispMat);
    displacedMesh.name = "mesh/displaced";
    displacedMesh.position.set(100, 0, -5);
    scene.add(displacedMesh);

    const shaderMat: THREE.ShaderMaterial = new THREE.ShaderMaterial();
    const customShaderMesh: THREE.Mesh = new THREE.Mesh(boxGeo, shaderMat);
    customShaderMesh.name = "mesh/custom-shader";
    customShaderMesh.position.set(100, 0, -5);
    scene.add(customShaderMesh);

    // 6. Hidden parent group with visible leaf child: traverseVisible must skip hidden subtree.
    const hiddenGroup: THREE.Group = new THREE.Group();
    hiddenGroup.visible = false;
    const childOfHidden: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    childOfHidden.name = "mesh/under-hidden-parent";
    childOfHidden.position.set(100, 0, -5);
    hiddenGroup.add(childOfHidden);
    scene.add(hiddenGroup);

    // 7. Valid culling control: genuinely off-camera leaf non-caster stock mesh IS hidden during beauty.
    const validLeafCull: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    validLeafCull.name = "leaf/off-camera-cullable";
    validLeafCull.position.set(100, 0, -5);
    validLeafCull.castShadow = false;
    scene.add(validLeafCull);

    // 8. Valid off-camera leaf shadow caster: stays visible with frustumCulled=true for WebGLShadowMap.
    const leafCaster: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    leafCaster.name = "leaf/off-camera-caster";
    leafCaster.position.set(100, 0, -5);
    leafCaster.castShadow = true;
    scene.add(leafCaster);

    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(0, 0, 0);
    cam.lookAt(0, 0, -5);

    try {
      const seen: Set<string> = new Set();
      let unculledFlagDuringDraw: boolean | undefined;
      let childOfHiddenVisibleDuringDraw: boolean | undefined;
      const renderer = {
        shadowMap: { enabled: true, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(renderedScene: THREE.Scene): void {
          unculledFlagDuringDraw = unculled.frustumCulled;
          childOfHiddenVisibleDuringDraw = childOfHidden.visible;
          renderedScene.traverseVisible((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh) seen.add(obj.name);
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];

      AutoMovieRenderScenePass.render(renderer, scene, cam, null, "beauty");

      // Caller-owned geometry.boundingSphere must NOT have been mutated.
      assert.equal(boxGeo.boundingSphere, null);
      // Descendants of off-camera parent mesh, InstancedMesh, BatchedMesh, frustumCulled=false,
      // displaced and custom-shader meshes, and off-camera shadow caster MUST all survive.
      assert.equal(seen.has("parent/off-camera"), true);
      assert.equal(seen.has("child/centered-in-view"), true);
      assert.equal(seen.has("instanced/offset-in-view"), true);
      assert.equal(seen.has("batched/off-camera-root"), true);
      assert.equal(seen.has("mesh/frustum-culled-false"), true);
      assert.equal(unculledFlagDuringDraw, false);
      assert.equal(seen.has("mesh/displaced"), true);
      assert.equal(seen.has("mesh/custom-shader"), true);
      assert.equal(seen.has("leaf/off-camera-caster"), true);
      // Hidden parent's child was never touched and never drawn.
      assert.equal(seen.has("mesh/under-hidden-parent"), false);
      assert.equal(childOfHiddenVisibleDuringDraw, true);
      // Valid off-camera leaf non-caster WAS culled during beauty and restored afterward!
      assert.equal(seen.has("leaf/off-camera-cullable"), false);
      assert.equal(validLeafCull.visible, true);

      // Restoration on draw throw: validLeafCull.visible MUST still restore to true.
      const throwingRenderer = {
        ...renderer,
        render(): void {
          assert.equal(validLeafCull.visible, false);
          throw new Error("simulated pass failure");
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      assert.throws(
        () => AutoMovieRenderScenePass.render(throwingRenderer, scene, cam, null, "beauty"),
        /simulated pass failure/,
      );
      assert.equal(validLeafCull.visible, true);
      assert.equal(unculled.frustumCulled, false);
    } finally {
      boxGeo.dispose();
      mat.dispose();
      dispMat.dispose();
      dispTex.dispose();
      shaderMat.dispose();
      batched.dispose();
    }
  });
});
