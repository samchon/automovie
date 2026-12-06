import type { IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksCustody } from "../../scene/IAutoMovieRenderSelectPlacedChecksCustody";
import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "../../scene/IAutoMovieRenderSelectPlacedChecksGripWindow";
import type { IEnvelope } from "./IEnvelope";
import { envelope } from "./envelope";
import { holderOf } from "./holderOf";
import { readGripExpected } from "./readGripExpected";

test("carries a rule's identity and its contact observed at the second", () => {
  const observed: IEnvelope = envelope(
    { key: "cup", required: true, path: "cup", paths: ["cup", "table"], contact: (seconds: number): IAutoMovieRenderObservePlacedSceneCheck["observedContact"] => ({ success: true, type: "absent", seconds }) },
    2,
  );
  assert.deepEqual(observed, {
    key: "cup",
    required: true,
    paths: ["cup", "table"],
    observedContact: { success: true, type: "absent", seconds: 2 },
  });
});

test("leaves out paths and contact the rule does not state", () => {
  assert.deepEqual(envelope({ key: "door", required: false, path: "door" }, 1), { key: "door", required: false });
  assert.deepEqual(envelope({ key: "door", required: false, path: "door", contact: (): undefined => undefined }, 1), { key: "door", required: false });
});

function custody(prop: THREE.Object3D, holders: Record<string, THREE.Object3D>): IAutoMovieRenderSelectPlacedChecksCustody {
  return { key: "cup", required: true, path: "cup", prop, holders, schedule: [] };
}

test("names the nearest holder above a prop, or none when the scene holds it", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const hero: THREE.Group = new THREE.Group();
  const hand: THREE.Group = new THREE.Group();
  const cup: THREE.Mesh = new THREE.Mesh();
  scene.add(hero);
  hero.add(hand);
  hand.add(cup);
  assert.equal(holderOf(scene, custody(cup, { hero, hand })), "hand");
  assert.equal(holderOf(scene, custody(cup, { hero })), "hero");
  assert.equal(holderOf(scene, custody(cup, {})), null);
});

test("cannot name a holder for a prop outside the scene", () => {
  const cup: THREE.Mesh = new THREE.Mesh();
  new THREE.Group().add(cup);
  assert.equal(holderOf(new THREE.Scene(), custody(cup, {})), undefined);
});

test("reads a static grip transform as is and a sampled one at the second", () => {
  const still: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const fixed: IAutoMovieRenderSelectPlacedChecksGripWindow.Expected = { type: "static", transform: still };
  assert.equal(readGripExpected(fixed, 3), still);
  const sampled: IAutoMovieRenderSelectPlacedChecksGripWindow.Expected = {
    type: "sampled",
    sample: (seconds: number): IAutoMovieRigidTransform => ({ position: { x: seconds, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
  };
  assert.deepEqual(readGripExpected(sampled, 3).position, { x: 3, y: 0, z: 0 });
});
