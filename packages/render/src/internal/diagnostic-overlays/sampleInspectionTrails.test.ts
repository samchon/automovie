import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IKeptTrailMoments } from "./IKeptTrailMoments";
import { sampleInspectionTrails } from "./sampleInspectionTrails";

/** A scene whose hero stands at `x = seconds`, with a log of its placements. */
function placed(entering: number | null) {
  const scene: THREE.Scene = new THREE.Scene();
  const hero: THREE.Object3D = new THREE.Object3D();
  hero.name = "hero";
  scene.add(hero);
  const other: THREE.Object3D = new THREE.Object3D();
  other.name = "hero2";
  const seeks: number[] = [];
  const seek = async (seconds: number): Promise<number | null> => {
    seeks.push(seconds);
    hero.position.x = seconds;
    other.position.x = 10 + seconds;
    // Placing this second mounts another object that the pattern names.
    if (seconds === entering) scene.add(other);
    return null;
  };
  return { scene, seek, seeks };
}

test("places the last second last and does not place a kept second again", async (): Promise<void> => {
  const { scene, seek, seeks } = placed(null);
  const kept: IKeptTrailMoments = { paths: "", moments: new Map() };
  const props = { scene, patterns: ["hero*"], times: [2, 0, 1], seek, last: 1, kept };
  const [trail] = await sampleInspectionTrails(props);
  assert.deepEqual(seeks, [0, 2, 1]);
  assert.deepEqual(trail!.times, [0, 1, 2]);
  assert.deepEqual(Array.from(trail!.positions), [0, 0, 0, 1, 0, 0, 2, 0, 0]);
  seeks.length = 0;
  await sampleInspectionTrails(props);
  assert.deepEqual(seeks, [1]);
});

test("reads every second again for the paths that the last second holds", async (): Promise<void> => {
  const { scene, seek, seeks } = placed(1);
  const trails = await sampleInspectionTrails({
    scene,
    patterns: ["hero*"],
    times: [0, 1, 2],
    seek,
    last: 1,
  });
  assert.deepEqual(seeks, [0, 2, 1, 0, 2, 1]);
  assert.deepEqual(
    trails.map(({ path, positions }) => [path, Array.from(positions)]),
    [
      ["hero", [0, 0, 0, 1, 0, 0, 2, 0, 0]],
      ["hero2", [10, 0, 0, 11, 0, 0, 12, 0, 0]],
    ],
  );
});
