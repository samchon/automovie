import type { IAutoMovieSceneDisplay } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { sceneFixture } from "../test/engine/sceneFixture";
import { buildScene } from "./buildScene";

describe("buildScene", (): void => {
  test("keeps the place of a node whose model nobody has, names it, and draws every other node", (): void => {
    const design: IAutoMovieSceneDisplay = sceneFixture();
    const { scene } = buildScene(design, (model): IAutoMovieRenderModelObject | undefined => model === "door-model"
      ? undefined : { object: new THREE.Group(), bones: new Map(), parts: new Map() });
    for (const { id, model } of design.nodes) {
      const group: THREE.Object3D = scene.getObjectByName(id)!;
      const missing: boolean = model === "door-model";
      assert.equal(group.children.length, missing ? 0 : 1);
      assert.deepEqual(readDrawFaults(group).map(({ code }): string => code), missing ? ["model-missing"] : []);
    }
  });
});
