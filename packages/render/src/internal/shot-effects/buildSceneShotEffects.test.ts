import type { IAutoMovieFluidDomain, IAutoMovieWaterFeature } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildSceneShotEffects } from "./buildSceneShotEffects";

/** A walled pool of two cells. */
const DOMAIN: IAutoMovieFluidDomain = {
  version: 1, id: "dam", units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0], depth: [1, 0], solid: [false, false], sources: [], drains: [], sprays: [],
};

function pool(id: string, domain: string, material: string | null): IAutoMovieWaterFeature {
  return { id, environment: "house", space: "court", domain, kind: "pond", mode: "flowing", boundaries: [], material };
}

describe("buildSceneShotEffects", (): void => {
  test("leaves out water without its domain, and draws the rest in the default material where its own is missing", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const effects: ReturnType<typeof buildSceneShotEffects> = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [DOMAIN], waterFeatures: [pool("dry", "nowhere", null), pool("tinted", "dam", "glass")] },
    });
    try {
      const group: THREE.Object3D = scene.getObjectByName("shot-effects")!;
      assert.deepEqual(readDrawFaults(group).map(({ code, about }) => [code, about]), [["water-undrawn", "pond/dry"]]);
      const water: THREE.Mesh = group.getObjectByName("water:dam") as THREE.Mesh;
      const spray: THREE.Mesh = group.getObjectByName("water-spray") as THREE.Mesh;
      assert.deepEqual(readDrawFaults(water.material as THREE.Material).map(({ code }) => code), ["material-missing"]);
      assert.equal(spray.material, water.material);
      effects.update(new THREE.PerspectiveCamera(), [{ shot: "pond", time: 0.5 }]);
      assert.equal(water.visible, true);
    } finally {
      effects.dispose();
    }
  });
});
