import type { IAutoMovieFluidDomain, IAutoMovieFluidFeature } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { mistEffect } from "../test/mistEffect";
import { buildSceneShotEffects } from "./buildSceneShotEffects";

/** A walled pool of two cells. */
const DOMAIN: IAutoMovieFluidDomain = {
  version: 1, id: "dam", units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0], depth: [1, 0], solid: [false, false], sources: [], drains: [], emitters: [],
};

function pool(id: string, domain: string, material: string | null): IAutoMovieFluidFeature {
  return { id, environment: "house", space: "court", domain, mode: "simulated", boundaries: [], material };
}

describe("buildSceneShotEffects", (): void => {
  test("a partial sample keeps its instances and reports the range only during that placement", (): void => {
    const scene = new THREE.Scene();
    const effect = mistEffect();
    effect.recipe.emission = { burst: 1, rate: 1e18, duration: 1 };
    const mounted = buildSceneShotEffects(scene, { yard: { effects: [effect] } });
    try {
      const mesh = scene.getObjectByName("shot-effects")!.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const camera = new THREE.PerspectiveCamera();
      for (const time of [1, 0, 1, null] as const) {
        mounted.update(camera, time === null ? [] : [{ shot: "yard", time }]);
        assert.equal(mesh.visible, time !== null);
        if (time !== null) assert.equal(mesh.count, time === 1 ? 3 : 1);
        assert.deepEqual(readDrawFaults(mesh).map(({ code }) => code), time === 1 ? ["effect-sample"] : []);
      }
    } finally {
      mounted.dispose();
    }
  });

  test("leaves out fluid without its domain, and draws the rest in the default material where its own is missing", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const effects: ReturnType<typeof buildSceneShotEffects> = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [DOMAIN], fluidFeatures: [pool("dry", "nowhere", null), pool("tinted", "dam", "glass")] },
    });
    try {
      const group: THREE.Object3D = scene.getObjectByName("shot-effects")!;
      assert.deepEqual(readDrawFaults(group).map(({ code, about }) => [code, about]), [["fluid-undrawn", "pond/dry"]]);
      const fluid: THREE.Mesh = group.getObjectByName("fluid:dam") as THREE.Mesh;
      const drops: THREE.Mesh = group.getObjectByName("fluid-drops") as THREE.Mesh;
      assert.deepEqual(readDrawFaults(fluid.material as THREE.Material).map(({ code }) => code), ["material-missing"]);
      assert.equal(drops.material, fluid.material);
      effects.update(new THREE.PerspectiveCamera(), [{ shot: "pond", time: 0.5 }]);
      assert.equal(fluid.visible, true);
    } finally {
      effects.dispose();
    }
  });

  test("draws fluid behind its last step as it stands there, and tells it until an earlier second is drawn", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const effects: ReturnType<typeof buildSceneShotEffects> = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [DOMAIN], fluidFeatures: [pool("tinted", "dam", null)] },
    });
    try {
      const fluid: THREE.Mesh = scene.getObjectByName("fluid:dam") as THREE.Mesh;
      // Twenty steps of a tenth of a second end at second 2.
      const drawn = [2, 9, 1].map((time) => {
        effects.update(new THREE.PerspectiveCamera(), [{ shot: "pond", time }]);
        assert.equal(fluid.visible, true);
        return { told: readDrawFaults(fluid).map(({ code }) => code), places: [...fluid.geometry.getAttribute("position").array] };
      });
      assert.deepEqual(drawn.map(({ told }) => told), [[], ["fluid-held"], []]);
      assert.deepEqual(drawn[1].places, drawn[0].places);
    } finally {
      effects.dispose();
    }
  });
});
