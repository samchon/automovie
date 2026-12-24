import type { IAutoMovieSceneShadows } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { listDrawFaults } from "../draw-faults/listDrawFaults";
import { nameUndrawnShadows } from "./nameUndrawnShadows";

/** The findings of a nested lamp beside a spot that casts too. */
function faults(shadows: IAutoMovieSceneShadows | null, change: Partial<THREE.PointLight> = {}): readonly (readonly [string, readonly string[]])[] {
  const scene: THREE.Scene = new THREE.Scene();
  const lamp: THREE.PointLight = new THREE.PointLight();
  const spot: THREE.SpotLight = new THREE.SpotLight();
  const group: THREE.Group = new THREE.Group();
  group.name = "ceiling";
  spot.name = "spot";
  spot.castShadow = true;
  Object.assign(lamp, { name: "lamp", castShadow: true }, change);
  scene.add(group.add(lamp), spot);
  // What an earlier filter left has to go.
  nameUndrawnShadows(scene, { enabled: true, type: "vsm" });
  nameUndrawnShadows(scene, shadows);
  return listDrawFaults(scene).findings.map(({ code, paths }) => [code, paths]);
}

describe("nameUndrawnShadows", (): void => {
  test("names a nested point light that casts under VSM", (): void => {
    assert.deepEqual(faults({ enabled: true, type: "vsm" }), [["shadow-undrawn", ["ceiling/lamp"]]]);
  });

  test("names nothing for a filter the kind has, without a cast, for a hidden light and where no shadow is asked for", (): void => {
    for (const type of ["pcf", "soft"] as const) assert.deepEqual(faults({ enabled: true, type }), []);
    assert.deepEqual(faults({ enabled: true, type: "vsm" }, { castShadow: false }), []);
    assert.deepEqual(faults({ enabled: true, type: "vsm" }, { visible: false }), []);
    assert.deepEqual(faults({ enabled: false, type: "vsm" }), []);
    assert.deepEqual(faults(null), []);
  });
});
