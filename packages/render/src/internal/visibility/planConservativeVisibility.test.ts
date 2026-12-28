import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";
import { planConservativeVisibility } from "./planConservativeVisibility";
import { withScopedVisibility } from "./withScopedVisibility";

describe("planConservativeVisibility and withScopedVisibility (#8762)", (): void => {
  test("never drops far visible large geometry in telephoto, orthographic, cropped, near-crossing or deformed views", (): void => {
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

  test("refuses incomplete opaque occlusion and restores scoped visibility even on draw failure", (): void => {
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
  });
});
