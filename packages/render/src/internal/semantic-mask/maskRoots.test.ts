import type {
  AutoMovieSemanticKind,
  IAutoMovieScene,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { sceneFixture } from "../../../../../tooling/test-runner/src/support/engine/sceneFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { maskRoots } from "./maskRoots";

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

function staged(design: IAutoMovieScene): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  design.nodes.forEach((): void => {
    scene.add(new THREE.Group());
  });
  return scene;
}

describe("maskRoots", (): void => {
  test("binds each designed node's entry to the top-level child at its index", (): void => {
    const design: IAutoMovieScene = sceneFixture();
    const scene: THREE.Scene = staged(design);
    const wall: IAutoMovieSemanticMaskEntry = entry("wall", "element", ["tower/hall-wall", "tower/vault-wall"]);
    const lantern: IAutoMovieSemanticMaskEntry = entry("lantern", "node", ["lantern"]);
    const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = maskRoots({
      scene,
      design,
      mask: mask([wall, lantern]),
    });
    assert.deepEqual(
      [...roots].map(([object, bound]): [number, string] => [scene.children.indexOf(object), bound.id]),
      [
        [0, "wall"],
        [1, "wall"],
        [4, "lantern"],
      ],
    );
  });

  test("also binds any descendant named after a node or an instance-set id", (): void => {
    const design: IAutoMovieScene = sceneFixture();
    const scene: THREE.Scene = staged(design);
    const crowd: THREE.Group = new THREE.Group();
    crowd.name = "crowd";
    const leaf: THREE.Mesh = new THREE.Mesh();
    leaf.name = "tower/loft-slab";
    scene.children[2]?.add(crowd, leaf);
    const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = maskRoots({
      scene,
      design,
      mask: mask([entry("crowd", "instance-set", []), entry("slab", "element", ["tower/loft-slab"])]),
    });
    // Node order first (child 3 is the slab), then traversal order.
    assert.deepEqual(
      [...roots].map(([object, bound]): [string, string] => [object.name, bound.id]),
      [
        ["", "slab"],
        ["crowd", "crowd"],
        ["tower/loft-slab", "slab"],
      ],
    );
    assert.equal(roots.has(scene.children[3] ?? leaf), true);
  });

  test("refuses a scene with fewer top-level children than designed nodes", (): void => {
    const design: IAutoMovieScene = sceneFixture();
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(new THREE.Group());
    assert.throws(
      (): unknown => maskRoots({ scene, design, mask: mask([]) }),
      /^Error: semantic mask cannot resolve staged nodes: the scene holds 1 top-level children for 5 designed nodes$/,
    );
  });
});
