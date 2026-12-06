import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { countDrawSeeks } from "./countDrawSeeks";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";

function subject(journal: string[]): IAutoMovieRenderDrawScene {
  return {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 2,
    fps: 24,
    width: 320,
    height: 180,
    seek: async (seconds: number): Promise<void> => {
      journal.push(`seek ${seconds}`);
    },
    place: (seconds: number): void => {
      journal.push(`place ${seconds}`);
    },
    seekShot: async (shot: string, time: number, seconds: number): Promise<void> => {
      journal.push(`shot ${shot} ${time} ${seconds}`);
    },
    dispose: (): void => {},
  };
}

test("counts every placement before forwarding it, and shares the other members", async (): Promise<void> => {
  const journal: string[] = [];
  const counts: number[] = [];
  const created: IAutoMovieRenderDrawScene = subject(journal);
  const counted: IAutoMovieRenderDrawScene = countDrawSeeks(created, (): void => {
    counts.push(journal.length);
  });
  await counted.seek(1.5);
  counted.place?.(0.5);
  await counted.seekShot?.("door", 0.25, 1);
  assert.deepEqual(journal, ["seek 1.5", "place 0.5", "shot door 0.25 1"]);
  // Each count happened before its placement ran.
  assert.deepEqual(counts, [0, 1, 2]);
  assert.equal(counted.scene, created.scene);
  assert.equal(counted.camera, created.camera);
});

test("a reusing placement counts the subject's placements through its own scene", async (): Promise<void> => {
  const journal: string[] = [];
  const placement: IDrawPlacement = createDrawPlacement(
    "hero",
    subject(journal),
    { localClippingEnabled: false },
    true,
  );
  assert.equal(placement.reusesPlacement, true);
  await placement.scene.seek(1);
  placement.scene.place?.(1);
  assert.equal(placement.seeks, 2);
  assert.deepEqual(journal, ["seek 1", "place 1"]);
});
