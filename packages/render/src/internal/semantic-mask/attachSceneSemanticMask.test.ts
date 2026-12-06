import type { IAutoMovieSemanticMaskBinding } from "@automovie/interface";
import * as THREE from "three";

import { sceneFixture } from "../../../../../tooling/test-runner/src/support/engine/sceneFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { attachSceneSemanticMask } from "./attachSceneSemanticMask";
import { readSceneSemanticMask } from "./readSceneSemanticMask";

describe("attachSceneSemanticMask", (): void => {
  test("attaches the binding by identity and replaces an earlier one", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const first: IAutoMovieSemanticMaskBinding = binding("a");
    const second: IAutoMovieSemanticMaskBinding = binding("b");
    attachSceneSemanticMask(scene, first);
    assert.equal(readSceneSemanticMask(scene), first);
    attachSceneSemanticMask(scene, second);
    assert.equal(readSceneSemanticMask(scene), second);
  });
});

function binding(digest: string): IAutoMovieSemanticMaskBinding {
  return {
    design: sceneFixture(),
    mask: {
      version: 2,
      protocol: "automovie.semantic-mask.v2",
      background: "#000000",
      entries: [],
      unaddressed: [],
      digest,
    },
  };
}
