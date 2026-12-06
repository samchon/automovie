import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderModelObject } from "../../index";
import { readSceneExpressionChannels } from "./readSceneExpressionChannels";

describe("readSceneExpressionChannels", (): void => {
  function model(dictionary: Record<string, number>, sunk: boolean): IAutoMovieRenderModelObject {
    const face: THREE.Mesh = new THREE.Mesh();
    face.morphTargetDictionary = dictionary;
    const object: THREE.Group = new THREE.Group();
    object.add(face);
    return {
      object,
      bones: new Map(),
      parts: new Map(),
      ...(sunk ? { expressionTargets: [{ setExpressionValue: (): void => undefined }] } : {}),
    };
  }

  test("carries a morph target by case-folded name and reports the rest missing, in request order", (): void => {
    assert.deepEqual(
      readSceneExpressionChannels(model({ BrowInnerUp: 0, customTwitch: 1 }, false), [
        "eyeSquintLeft",
        "browInnerUp",
        "CUSTOMTWITCH",
      ]),
      { carried: ["browInnerUp", "CUSTOMTWITCH"], missing: ["eyeSquintLeft"] },
    );
  });

  test("carries the preset and ARKit names an expression sink receives, by exact name", (): void => {
    assert.deepEqual(
      readSceneExpressionChannels(model({}, true), ["eyeSquintLeft", "happy", "EyeSquintLeft", "signerOnlyMarker"]),
      { carried: ["eyeSquintLeft", "happy"], missing: ["EyeSquintLeft", "signerOnlyMarker"] },
    );
  });
});
