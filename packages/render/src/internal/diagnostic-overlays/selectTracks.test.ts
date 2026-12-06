import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITrack } from "./ITrack";
import { selectTracks } from "./selectTracks";

function named<T extends THREE.Object3D>(object: T, name: string): T {
  object.name = name;
  return object;
}

test("tracks the outermost match of each pattern once", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const hero: THREE.Group = named(new THREE.Group(), "hero");
  const hand: THREE.Mesh = named(new THREE.Mesh(), "hand");
  const door: THREE.Mesh = named(new THREE.Mesh(), "door");
  scene.add(hero, door);
  hero.add(hand);
  const tracks: ITrack[] = selectTracks(scene, ["hero", "hero/hand", "door"]);
  assert.deepEqual(tracks.map((track: ITrack): string => track.path), ["hero", "hero/hand", "door"]);
  assert.equal(tracks[0]!.object, hero);
  assert.deepEqual(
    [tracks[0]!.active, tracks[0]!.parents, tracks[0]!.placed, tracks[0]!.previous, tracks[0]!.segments],
    [undefined, [], undefined, undefined, []],
  );
  // A pattern matching both the hero and its hand keeps only the hero.
  assert.deepEqual(selectTracks(scene, ["h*"]).map((track: ITrack): string => track.path), ["hero"]);
});

test("refuses a pattern that matches nothing and more than 64 paths", () => {
  const scene: THREE.Scene = new THREE.Scene();
  for (let i: number = 0; i < 65; ++i) scene.add(named(new THREE.Object3D(), `n${i}`));
  assert.throws(() => selectTracks(scene, ["ghost"]), { message: 'Trail pattern "ghost" matches no object' });
  assert.throws(() => selectTracks(scene, ["n*"]), { message: "A trail can select at most 64 scene paths" });
});
