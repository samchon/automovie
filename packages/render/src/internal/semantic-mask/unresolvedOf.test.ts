import type {
  AutoMovieSemanticKind,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unresolvedOf } from "./unresolvedOf";

function entry(id: string, kind: AutoMovieSemanticKind, nodes: string[]): IAutoMovieSemanticMaskEntry {
  return { id, kind, label: null, color: "#00ff00", owner: null, nodes, slot: null };
}

function mask(entries: IAutoMovieSemanticMaskEntry[]): IAutoMovieSemanticMask {
  return {
    version: 2,
    protocol: "automovie.semantic-mask.v2",
    background: "#000000",
    entries,
    unaddressed: [],
    digest: "digest",
  };
}

describe("unresolvedOf", (): void => {
  test("lists, in mask order, every drawable entry no scene root resolved", (): void => {
    const resolved: IAutoMovieSemanticMaskEntry = entry("wall", "element", ["wall"]);
    const source: IAutoMovieSemanticMask = mask([
      entry("door", "opening", ["door"]),
      resolved,
      entry("crowd", "instance-set", []),
      entry("chair", "node", ["chair"]),
    ]);
    assert.deepEqual(unresolvedOf(source, new Map([[new THREE.Object3D(), resolved]])), ["door", "crowd", "chair"]);
  });

  test("ignores an entry with no nodes unless it is an instance set", (): void => {
    assert.deepEqual(unresolvedOf(mask([entry("room", "space", [])]), new Map()), []);
  });

  test("matches resolution by entry id, not by entry identity", (): void => {
    const source: IAutoMovieSemanticMask = mask([entry("wall", "element", ["wall"])]);
    assert.deepEqual(unresolvedOf(source, new Map([[new THREE.Object3D(), entry("wall", "element", ["wall"])]])), []);
  });
});
