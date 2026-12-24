import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";

import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { POLYGON_CONTACT_PARTS } from "../inspection-identity/POLYGON_CONTACT_PARTS";
import { createTestProduction } from "../test/engine/createTestProduction";
import { collectCustodyAllowances } from "./collectCustodyAllowances";
import { createFilmProductionCollisionCache } from "./createFilmProductionCollisionCache";
import { inspectFilmProduction } from "./inspectFilmProduction";

describe("collectCustodyAllowances and grouped prop contact binding", (): void => {
  test("admits shallow hand-to-ball touch during active humanPerformance custody while keeping deep and post-release penetrations as blocking errors", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
    const handGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const ballGeo: THREE.SphereGeometry = new THREE.SphereGeometry(0.121, 16, 12);
    const mat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();

    const actor: THREE.Group = new THREE.Group();
    actor.name = "actor.miyagi";
    const poly: THREE.Group = new THREE.Group();
    poly.name = "human.polygon";
    const surface: THREE.Group = new THREE.Group();
    surface.name = "human.polygon.surface";
    const rightHandGroup: THREE.Group = new THREE.Group();
    rightHandGroup.name = "human.polygon.rightHand";
    const rightHandMesh: THREE.Mesh = new THREE.Mesh(handGeo, mat);
    rightHandGroup.add(rightHandMesh);
    POLYGON_CONTACT_PARTS.set(rightHandGroup, rightHandMesh);
    const leftFootGroup: THREE.Group = new THREE.Group();
    leftFootGroup.name = "human.polygon.leftFoot";
    const leftFootMesh: THREE.Mesh = new THREE.Mesh(handGeo, mat);
    leftFootGroup.position.set(0, -1, 0);
    leftFootGroup.add(leftFootMesh);
    POLYGON_CONTACT_PARTS.set(leftFootGroup, leftFootMesh);
    surface.add(rightHandGroup, leftFootGroup);
    poly.add(surface);
    actor.add(poly);

    const propRoot: THREE.Group = new THREE.Group();
    propRoot.name = "prop.basketball";
    const archetype: THREE.Group = new THREE.Group();
    archetype.name = "basketball.archetype";
    const ballMesh: THREE.Mesh = new THREE.Mesh(ballGeo, mat);
    ballMesh.name = "ball";
    archetype.add(ballMesh);
    propRoot.add(archetype);

    scene.add(actor, propRoot);
    camera.position.set(0, 0, 4);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    const production = createTestProduction([{ shot: "court", start: 1.5, duration: 4 }]);
    const hold = production.project("play-0", { start: 1.5, end: 4 });
    assert.ok(hold.success && hold.value);
    const custody = {
      paths: { miyagi: "actor.miyagi" },
      windows: [{ ...hold.value, carrier: "miyagi", prop: "basketball", bone: "rightHand" as const }],
    };

    function runAt(filmTime: number, overlapMetres: number) {
      // Hand box extends to x = +0.05; ball sphere has radius 0.121.
      propRoot.position.set(0.05 + 0.121 - overlapMetres, 0, 0);
      scene.updateMatrixWorld(true);
      return inspectFilmProduction({
        name: "one-step",
        production: {
          scene,
          camera,
          seek: (): void => undefined,
          dispose: (): void => undefined,
        },
        custody,
        geometry,
        collisions: createFilmProductionCollisionCache(),
        sample: {
          scene,
          camera,
          time: { filmTime },
          width: 320,
          height: 320,
          mode: "capture",
        },
      });
    }

    try {
      // 0.67 mm touch during active custody hold -> permitted-contact (non-blocking warning).
      const shallow = runAt(0.0, 0.00067);
      const shallowPermitted = shallow.findings.filter((f) => f.code === "permitted-contact");
      const shallowErrors = shallow.findings.filter((f) => f.code === "scene-penetration");
      assert.equal(shallowPermitted.length, 1);
      assert.equal(isBlockingInspectionFinding(shallowPermitted[0]!), false);
      assert.equal(shallowErrors.length, 0);

      // 25 mm deep penetration even during custody -> blocking scene-penetration error.
      const deep = runAt(0.0, 0.025);
      const deepErrors = deep.findings.filter((f) => f.code === "scene-penetration");
      assert.equal(deepErrors.length, 1);
      assert.equal(isBlockingInspectionFinding(deepErrors[0]!), true);

      // 0.67 mm overlap after custody release (t = 3.0 s > hold end 2.5 s) -> blocking error.
      assert.equal(runAt(2.5, 0.00067).findings.filter((f) => f.code === "scene-penetration").length, 1);
      const released = runAt(3.0, 0.00067);
      const releasedErrors = released.findings.filter((f) => f.code === "scene-penetration");
      assert.equal(releasedErrors.length, 1);
      assert.equal(isBlockingInspectionFinding(releasedErrors[0]!), true);

      // Any bone carries, with what hangs from it, and so does a carrier without one.
      const window = custody.windows[0]!;
      const permits = (bone: "rightLowerArm" | "leftHand" | null): number =>
        collectCustodyAllowances(scene, { ...custody, windows: [{ ...window, bone }] }).length;
      assert.deepEqual([permits("rightLowerArm"), permits("leftHand"), permits(null)], [1, 0, 2]);

      // Grouped prop passed directly to selectPlacedChecks({ grips }) binds its child ball mesh.
      const checks = AutoMovieRenderInspection.selectPlacedChecks({
        scene,
        time: { filmTime: 0.5 },
        fps: 30,
        grips: [
          {
            key: "dribble",
            required: true,
            path: "dribble",
            maxDistance: 0.05,
            maxAngle: 0.2,
            windows: [
              {
                from: 0,
                to: 2.5,
                hand: rightHandGroup,
                prop: propRoot,
                expected: {
                  type: "static",
                  transform: {
                    position: { x: 0.17, y: 0, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              },
            ],
          },
        ],
      });
      assert.equal(checks[0]?.contactAllowance?.first, rightHandMesh);
      assert.equal(checks[0]?.contactAllowance?.second, ballMesh);
    } finally {
      handGeo.dispose();
      ballGeo.dispose();
      mat.dispose();
    }
  });
});
