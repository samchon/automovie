import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";
import { bindCollisionCord } from "./bindCollisionCord";

describe("bindCollisionCord", (): void => {
  test("records the drawn cord under the collision key, replacing an earlier record", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    const first: AutoMovieRenderCollisionSource.ICord = { radius: 0.01, points: [0, 0, 0, 0, 1, 0] };
    const second: AutoMovieRenderCollisionSource.ICord = { radius: 0.02, points: [0, 0, 0, 1, 0, 0] };
    bindCollisionCord(object, first);
    assert.deepEqual(object.userData[KEY], { kind: "cord", source: first });
    bindCollisionCord(object, second);
    assert.equal(object.userData[KEY].source, second);
  });

  test("clears the record with null and leaves other user data alone", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    object.userData.other = 1;
    bindCollisionCord(object, { radius: 0.01, points: [] });
    bindCollisionCord(object, null);
    assert.deepEqual(object.userData, { other: 1 });
  });
});
