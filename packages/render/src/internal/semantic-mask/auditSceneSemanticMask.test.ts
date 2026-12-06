import type {
  AutoMovieSemanticKind,
  IAutoMovieScene,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { sceneFixture } from "../../../../../tooling/test-runner/src/support/engine/sceneFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { auditSceneSemanticMask } from "./auditSceneSemanticMask";

function entry(id: string, kind: AutoMovieSemanticKind, nodes: string[]): IAutoMovieSemanticMaskEntry {
  return { id, kind, label: null, color: "#00ff00", owner: null, nodes, slot: null };
}

describe("auditSceneSemanticMask", (): void => {
  test("counts meshes outside every addressed subtree and lists entries no root resolved", (): void => {
    const design: IAutoMovieScene = sceneFixture();
    const scene: THREE.Scene = new THREE.Scene();
    design.nodes.forEach((): void => {
      const group: THREE.Group = new THREE.Group();
      group.add(new THREE.Mesh());
      scene.add(group);
    });
    // A stray mesh and a stray empty object at the top level.
    scene.add(new THREE.Mesh(), new THREE.Object3D());
    const mask: IAutoMovieSemanticMask = {
      version: 2,
      protocol: "automovie.semantic-mask.v2",
      background: "#000000",
      entries: [
        entry("wall", "element", ["tower/hall-wall", "tower/vault-wall"]),
        entry("lantern", "node", ["lantern"]),
        entry("crowd", "instance-set", []),
      ],
      unaddressed: [],
      digest: "digest",
    };
    // Door and slab subtrees (two meshes) plus the stray mesh are unaddressed.
    assert.deepEqual(auditSceneSemanticMask({ scene, design, mask }), {
      unresolved: ["crowd"],
      unaddressed: 3,
    });
  });
});
