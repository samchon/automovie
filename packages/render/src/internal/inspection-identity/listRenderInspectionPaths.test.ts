import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { listRenderInspectionPaths } from "./listRenderInspectionPaths";

describe("listRenderInspectionPaths", (): void => {
  test("lists every drawable, hidden ones too, in traversal order with its path", (): void => {
    function name<T extends THREE.Object3D>(object: T, label: string): T {
      object.name = label;
      return object;
    }
    const arm: THREE.Mesh = name(new THREE.Mesh(), "arm");
    const wire: THREE.Line = name(new THREE.Line(), "wire");
    wire.visible = false;
    const dots: THREE.Points = name(new THREE.Points(), "dots");
    const sprite: THREE.Sprite = name(new THREE.Sprite(), "sprite");
    const hero: THREE.Group = name(new THREE.Group(), "hero");
    // Groups, bones, lights and cameras only lend their names.
    const bone: THREE.Bone = name(new THREE.Bone(), "bone");
    bone.add(wire);
    hero.add(arm, bone);
    const root: THREE.Scene = new THREE.Scene();
    root.add(hero, dots, name(new THREE.PointLight(), "lamp"), name(new THREE.PerspectiveCamera(), "eye"), sprite);
    const listed = listRenderInspectionPaths(root);
    assert.deepEqual(
      listed.map((entry) => [entry.path, entry.object]),
      [
        ["hero/arm", arm],
        ["hero/bone/wire", wire],
        ["dots", dots],
        ["sprite", sprite],
      ],
    );
  });
});
