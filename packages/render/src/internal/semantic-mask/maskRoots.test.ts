import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSceneDisplay,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSemanticMask } from "../../scene/viewer/AutoMovieRenderSemanticMask";
import { sceneFixture } from "../test/engine/sceneFixture";
import { maskRoots } from "./maskRoots";

function entry(id: string, kind: string, nodes: string[]): IAutoMovieSemanticMaskEntry {
  return { id, kind, label: null, color: "#00ff00", owner: null, nodes, slot: null };
}

function mask(entries: IAutoMovieSemanticMaskEntry[]): IAutoMovieSemanticMask {
  return {
    version: 3,
    protocol: "automovie.semantic-mask.v3",
    background: "#000000",
    entries,
    unaddressed: [],
    digest: "digest",
  };
}

/** A scene of anonymous groups, each bound to its node, in reversed order. */
function staged(design: IAutoMovieSceneDisplay): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  for (const node of [...design.nodes].reverse()) {
    const group: THREE.Group = new THREE.Group();
    AutoMovieRenderSemanticMask.bindNode(group, node.id);
    scene.add(group);
  }
  return scene;
}

describe("maskRoots", (): void => {
  test("finds the object of each node an entry lists, in any order of the scene", (): void => {
    const design: IAutoMovieSceneDisplay = sceneFixture();
    const scene: THREE.Scene = staged(design);
    const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = maskRoots({
      scene,
      mask: mask([
        entry("wall", "element", ["tower/hall-wall", "tower/vault-wall"]),
        entry("lantern", "node", ["lantern"]),
      ]),
    });
    assert.deepEqual(
      [...roots].map(([object, bound]): [string, string] =>
        [design.nodes[design.nodes.length - 1 - scene.children.indexOf(object)]!.id, bound.id]),
      [
        ["lantern", "lantern"],
        ["tower/vault-wall", "wall"],
        ["tower/hall-wall", "wall"],
      ],
    );
  });

  test("indexes a mask's entries once however often it is applied", (): void => {
    const counts: number[][] = [8, 16].map((size: number): number[] => {
      let reads: number = 0;
      const masked: IAutoMovieSemanticMask = mask(
        Array.from({ length: size }, (_, at): IAutoMovieSemanticMaskEntry => ({
          ...entry(`e${at}`, "element", []),
          get nodes(): string[] {
            ++reads;
            return [`n${at}`];
          },
        })),
      );
      const scene: THREE.Scene = new THREE.Scene();
      const leaf: THREE.Mesh = new THREE.Mesh();
      leaf.name = `n${size - 1}`;
      scene.add(leaf);
      assert.equal(maskRoots({ scene, mask: masked }).get(leaf)?.id, `e${size - 1}`);
      const first: number = reads;
      reads = 0;
      assert.equal(maskRoots({ scene, mask: masked }).get(leaf)?.id, `e${size - 1}`);
      return [first > 0 ? 1 : 0, reads];
    });
    assert.deepEqual(counts, [[1, 0], [1, 0]]);
  });

  test("also finds any descendant by its name", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const crowd: THREE.Group = new THREE.Group();
    crowd.name = "crowd";
    const leaf: THREE.Mesh = new THREE.Mesh();
    leaf.name = "tower/loft-slab";
    scene.add(new THREE.Group().add(crowd, leaf));
    const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = maskRoots({
      scene,
      mask: mask([entry("crowd", "population", ["crowd"]), entry("slab", "element", ["tower/loft-slab"])]),
    });
    assert.deepEqual(
      [...roots].map(([object, bound]): [string, string] => [object.name, bound.id]),
      [
        ["crowd", "crowd"],
        ["tower/loft-slab", "slab"],
      ],
    );
  });
});
