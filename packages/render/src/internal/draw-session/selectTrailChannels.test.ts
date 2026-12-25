import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { selectTrailChannels } from "./selectTrailChannels";

describe("selectTrailChannels", (): void => {
  const channel = (
    path: string,
    id: string,
    owner: string,
  ): IAutoMovieRenderTrailChannel => ({
    owner,
    path,
    id,
    label: id,
    unit: "cycle",
    type: "scalar",
    read: (): number => 0,
  });

  test("takes the channels of the path in their order", (): void => {
    const legs: IAutoMovieRenderTrailChannel[] = [
      channel("horse", "left fore", "walk"),
      channel("rider", "left fore", "walk"),
      channel("horse", "right hind", "walk"),
    ];
    const scene: THREE.Scene = new THREE.Scene();
    assert.deepEqual(selectTrailChannels(scene, legs, "horse"), [legs[0], legs[2]]);
    assert.deepEqual(selectTrailChannels(scene, legs, "ball"), []);
    assert.deepEqual(readDrawFaults(scene), []);
  });

  test("reads the first of two owners of one id and names both", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const doors: IAutoMovieRenderTrailChannel[] = [
      channel("door", "angle", "the hinge"),
      channel("door", "angle", "the check"),
      channel("door", " ", "the hinge"),
    ];
    assert.deepEqual(selectTrailChannels(scene, doors, "door"), [doors[0]]);
    const [doubled, unnamed, ...others] = readDrawFaults(scene);
    assert.match(doubled!.message, /"angle" of "door".*the hinge.*the check/u);
    assert.match(unnamed!.message, /the hinge has no id/u);
    assert.equal(others.length, 0);
  });
});
