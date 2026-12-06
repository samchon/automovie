import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { morphTargetDriversOf } from "./morphTargetDriversOf";

describe("morphTargetDriversOf", (): void => {
  test("reads the driver record the builder left on a mesh", (): void => {
    const drivers: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[] = [
      { name: "smile", driver: null },
      { name: "blink", driver: null },
    ];
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.userData.automovieMorphTargetDrivers = drivers;
    assert.equal(morphTargetDriversOf(mesh), drivers);
  });

  test("returns null for a mesh the builder gave no drivers", (): void => {
    assert.equal(morphTargetDriversOf(new THREE.Mesh()), null);
  });
});
