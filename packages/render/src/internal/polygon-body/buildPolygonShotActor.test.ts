import type { IAutoMovieHumanBonePlacement, IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildPolygonShotActor } from "./buildPolygonShotActor";
import type { IBuildPolygonShotActorInput } from "./IBuildPolygonShotActorInput";
import type { IBuildPolygonShotActorResult } from "./IBuildPolygonShotActorResult";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

function witness(): [THREE.Object3D, () => number] {
  const node: THREE.Object3D = new THREE.Object3D();
  let reads: number = 0;
  Object.defineProperty(node, "matrixWorldAutoUpdate", {
    get: (): boolean => {
      ++reads;
      return true;
    },
  });
  return [node, (): number => reads];
}

function input(seen: number[], actorFrameAt?: (seconds: number) => IAutoMovieRigidTransform): IBuildPolygonShotActorInput {
  return {
    shot: { id: "shot" },
    subject: "actor",
    opening: fixture,
    poseAt: (seconds: number): { posed: IAutoMovieHumanBonePlacement[] } => {
      seen.push(seconds);
      return { posed: fixture.posed };
    },
    ...(actorFrameAt === undefined ? {} : { actorFrameAt }),
    frameRate: { numerator: 24, denominator: 1 },
  };
}

describe("buildPolygonShotActor", (): void => {
  test("refreshes the staged drawing once per layer, at the world frame the staging names", (): void => {
    // Before #4762 the drawing refreshed its world once for the pose and again
    // after the caller staged it: two passes per layer.
    const seen: number[] = [];
    const actor: IBuildPolygonShotActorResult = buildPolygonShotActor(
      input(seen, (seconds: number): IAutoMovieRigidTransform => ({ position: { x: 4 * seconds, y: 2, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } })),
    );
    const parent: THREE.Group = new THREE.Group();
    parent.position.set(9, 8, 7);
    parent.quaternion.set(0, 1, 0, 0);
    parent.add(actor.drawing.object);
    parent.updateMatrixWorld();
    const [probe, passes] = witness();
    actor.drawing.bones.get("head")?.add(probe);
    try {
      actor.drawLayer({ shot: "shot", sourceFrame: 24, weight: 1 });
      actor.drawLayer({ shot: "shot", sourceFrame: 12, weight: 1 });
      assert.equal(passes(), 2);
      assert.deepEqual(seen.slice(-2), [1, 0.5]);
      // The last layer stages the actor at (2, 2, 0), facing a half turn, in the world.
      const world: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(actor.drawing.object.matrixWorld);
      assert.ok(world.distanceTo(new THREE.Vector3(2, 2, 0)) < 1e-12);
      const facing: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(actor.drawing.object.matrixWorld);
      assert.ok(Math.abs(Math.abs(facing.y) - 1) < 1e-12);
    } finally {
      actor.drawing.dispose();
    }
  });

  test("draws an unstaged actor in place and refuses another shot's layer and a non-unit staging", (): void => {
    const seen: number[] = [];
    const still: IBuildPolygonShotActorResult = buildPolygonShotActor(input(seen));
    still.drawLayer({ shot: "shot", sourceFrame: 48, weight: 1 });
    assert.deepEqual([seen.at(-1), still.drawing.object.position.toArray()], [2, [0, 0, 0]]);
    assert.throws((): void => still.drawLayer({ shot: "other", sourceFrame: 0, weight: 1 }), /Polygon actor actor belongs to shot shot/u);
    still.drawing.dispose();
    const skewed: IBuildPolygonShotActorResult = buildPolygonShotActor(
      input([], (): IAutoMovieRigidTransform => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } })),
    );
    assert.throws((): void => skewed.drawLayer({ shot: "shot", sourceFrame: 0, weight: 1 }), /Invalid staging frame for polygon actor actor/u);
    skewed.drawing.dispose();
  });
});
