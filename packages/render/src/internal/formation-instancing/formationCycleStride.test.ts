import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { formationCycleStride } from "./formationCycleStride";

test("formationCycleStride is the ground distance one stride of the planted foot's track covers", (): void => {
  function point(x: number, y: number, z: number): THREE.Vector3 {
    return new THREE.Vector3(x, y, z);
  }
  const planted: THREE.Vector3[] = [
    point(0, 0, 0),
    point(1, 2, 0),
    point(2, 0, 0),
    point(1, 2, 0),
  ];
  const raised: THREE.Vector3[] = [point(0, 1, 0), point(9, 3, 9)];
  assert.deepEqual(formationCycleStride([raised, planted]), 4, "stride");
  assert.deepEqual(formationCycleStride([]), 0, "no tracks");
  assert.deepEqual(
    formationCycleStride([[point(1, 0, 1), point(1, 1, 1)]]),
    0,
    "standing",
  );
});
