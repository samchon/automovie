import type { IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { CARTOON_NORMAL } from "./CARTOON_NORMAL";
import type { ICartoonUnit } from "./ICartoonUnit";
import { collectCartoonUnits } from "./collectCartoonUnits";
import { prepareCartoonNormals } from "./prepareCartoonNormals";

/** What a cartoon averages of a surface before and after its shape is edited. */
describe("prepareCartoonNormals", (): void => {
  /** The tube, wider by `rate` of its radius for each metre up, which tilts its normals. */
  function flare(rate: number): { model: IAutoMovieModel; positions: number[] } {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const { geometry } = model.parts[0]!;
    assert.equal(geometry.type, "mesh");
    const { mesh } = geometry;
    const positions: number[] = Array.from(mesh.positions);
    for (let at: number = 0; at < positions.length; at += 3) {
      const scale: number = 1 + rate * positions[at + 1]!;
      positions[at]! *= scale;
      positions[at + 2]! *= scale;
    }
    mesh.positions = positions;
    mesh.normals = null;
    return { model, positions };
  }

  function unitOf(instance: IAutoMovieRenderModelInstance): ICartoonUnit {
    AutoMovieRenderStyle.describe(instance.model.parts.get("tube") as THREE.Mesh, {
      form: "surface",
      smoothing: 0.1,
    });
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(instance.model.object);
    const units: ICartoonUnit[] = collectCartoonUnits(scene, new THREE.PerspectiveCamera());
    assert.equal(units.length, 1);
    assert.ok(units[0]!.pieces.length > 1, "the surface is drawn in pieces");
    return units[0]!;
  }

  function attributesOf({ pieces }: ICartoonUnit): THREE.BufferAttribute[] {
    return pieces.map(({ geometry }) => geometry.getAttribute(CARTOON_NORMAL) as THREE.BufferAttribute);
  }

  function averagesOf(unit: ICartoonUnit): number[][] {
    assert.equal(prepareCartoonNormals(unit), true);
    return attributesOf(unit).map(({ array }) => Array.from(array));
  }

  /** What a surface averages that was built in a shape and never edited. */
  function fresh(rate: number): number[][] {
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(flare(rate).model);
    const instance: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      return averagesOf(unitOf(instance));
    } finally {
      instance.dispose();
      template.dispose(true);
    }
  }

  test.each([false, true])(
    "averages an edited shape as a fresh one, with a draw before the edit %s",
    (drawn: boolean): void => {
      const template: IAutoMovieRenderPreparedModel = prepareSceneModel(flare(0).model);
      const edited: IAutoMovieRenderModelInstance = template.instantiate();
      const sibling: IAutoMovieRenderModelInstance = template.instantiate();
      const straight: number[][] = fresh(0);
      try {
        const unit: ICartoonUnit = unitOf(edited);
        if (drawn) assert.deepEqual(averagesOf(unit), straight);
        for (const rate of [0.4, 0.2, 0.4]) {
          const expected: number[][] = fresh(rate);
          assert.notDeepEqual(expected, straight);
          edited.applyShape({ positions: new Map([["tube", flare(rate).positions]]) });
          assert.deepEqual(averagesOf(unit), expected, `flare ${rate}`);
        }
        assert.deepEqual(averagesOf(unitOf(sibling)), straight);
      } finally {
        edited.dispose();
        sibling.dispose();
        template.dispose(true);
      }
    },
  );

  test("averages once for each edit, in the buffers of the first one", (): void => {
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(flare(0).model);
    const instance: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      const unit: ICartoonUnit = unitOf(instance);
      averagesOf(unit);
      instance.applyShape({ positions: new Map([["tube", flare(0.4).positions]]) });
      averagesOf(unit);
      const buffers: THREE.BufferAttribute[] = attributesOf(unit);
      const versions: number[] = buffers.map(({ version }) => version);
      averagesOf(unit);
      instance.applyShape({ positions: new Map([["tube", flare(0.4).positions]]) });
      averagesOf(unit);
      assert.deepEqual(buffers.map(({ version }) => version), versions);
      instance.applyShape({ positions: new Map([["tube", flare(0.2).positions]]) });
      averagesOf(unit);
      averagesOf(unit);
      attributesOf(unit).forEach((attribute, index): void => {
        assert.equal(attribute, buffers[index]);
        assert.equal(attribute.version, versions[index]! + 1);
      });
    } finally {
      instance.dispose();
      template.dispose(true);
    }
  });

  test("leaves a surface its own normals when they are written as it plays", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    AutoMovieRenderStyle.describe(mesh, { form: "surface", smoothing: 0.1 });
    (mesh.geometry.getAttribute("normal") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(mesh);
    const [unit]: ICartoonUnit[] = collectCartoonUnits(scene, new THREE.PerspectiveCamera());
    assert.equal(prepareCartoonNormals(unit!), false);
    assert.equal(mesh.geometry.hasAttribute(CARTOON_NORMAL), false);
  });
});
