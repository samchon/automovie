import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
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

test("names a pattern that matches nothing and tracks every match of one that does", () => {
  const scene: THREE.Scene = new THREE.Scene();
  for (let i: number = 0; i < 500; ++i) scene.add(named(new THREE.Object3D(), `n${i}`));
  assert.equal(selectTracks(scene, ["ghost", "n*"]).length, 500);
  assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]), [["trail-unmatched", "ghost"]]);
  assert.equal(selectTracks(scene, ["n*"]).length, 500);
  assert.deepEqual(readDrawFaults(scene), []);
});
