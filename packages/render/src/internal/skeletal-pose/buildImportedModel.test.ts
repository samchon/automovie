import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildImportedModel } from "./buildImportedModel";

function named<T extends THREE.Object3D>(object: T, name: string): T {
  object.name = name;
  return object;
}

function box(): THREE.Group {
  const root: THREE.Group = named(new THREE.Group(), "box");
  const lid: THREE.Mesh = named(
    new THREE.Mesh(new THREE.BoxGeometry(), [
      Object.assign(new THREE.MeshBasicMaterial(), { name: "wood" }),
      new THREE.MeshBasicMaterial(),
    ]),
    "lid",
  );
  lid.position.set(0, 1, 0);
  lid.add(named(new THREE.Object3D(), "label"));
  root.add(lid, named(new THREE.Object3D(), "lid"), new THREE.Object3D(), new THREE.Object3D());
  return root;
}

describe("buildImportedModel", (): void => {
  test("keeps a bone of any name and leaves out a missing node", (): void => {
    const tail: THREE.Object3D = new THREE.Object3D();
    const { bones }: IAutoMovieRenderModelObject = buildImportedModel({
      object: new THREE.Group().add(tail),
      bones: { tail, wing: null },
    });
    assert.deepEqual([...bones], [["tail", tail]]);
  });

  test("addresses every node by its path, a repeated or missing name included", (): void => {
    const root: THREE.Group = box();
    const model: IAutoMovieRenderModelObject = buildImportedModel({
      object: root,
      nodeOf: (object: THREE.Object3D): number | undefined => (object.name === "lid" ? 7 : undefined),
    });
    assert.deepEqual([...model.parts.keys()], ["box", "box/lid", "box/lid/label", "box/lid~2", "box/node", "box/node~2"]);
    assert.equal(model.parts.get("box/lid~2"), root.children[1]);
    const lid: NonNullable<ReturnType<NonNullable<typeof model.importedNodes>["get"]>> = model.importedNodes!.get("box/lid")!;
    assert.deepEqual([lid.parent, lid.index, lid.materials], ["box", 7, ["wood", ""]]);
    assert.deepEqual(lid.rest.translation, { x: 0, y: 1, z: 0 });
    assert.deepEqual([model.importedNodes!.get("box")!.parent, model.importedNodes!.get("box")!.index, model.importedNodes!.get("box")!.materials], [null, null, null]);
  });

  test("passes an optional skin rig through for rest-pose retargeting and omits it when absent", (): void => {
    const rig: IAutoMovieSkinRig = {
      rig: {
        type: "rig",
        id: "imported-arm",
        links: [{ id: "root", mass: null, solids: [] }],
        joints: [],
      },
      root: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const withRig: IAutoMovieRenderModelObject = buildImportedModel({
      object: new THREE.Group(),
      rig,
    });
    assert.equal(withRig.rig, rig);
    const withoutRig: IAutoMovieRenderModelObject = buildImportedModel({
      object: new THREE.Group(),
    });
    assert.equal(withoutRig.rig, undefined);
    assert.equal("rig" in withoutRig, false);
  });
});
