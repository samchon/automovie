import assert from "node:assert/strict";
import type {
  IAutoMovieInspectionGrid,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionEffect,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderInspectionHandle,
} from "../../index";
import { readRequestEffects } from "../../internal/inspection-identity/readRequestEffects";
import { InspectionScene } from "../../internal/test/render/InspectionScene";
import { observeSceneChange } from "../../internal/test/render/observeSceneChange";

const { ADDED, GEOMETRY, MATERIAL, SCREEN, VISIBILITY }: typeof AutoMovieRenderInspectionEffect =
  AutoMovieRenderInspectionEffect;

/**
 * An applied inspection states what it changed, and the scene agrees.
 *
 * Each request is applied to a scene of two boxes and a skeleton of two bones.
 * The declared effects are the ones the operation is known to have, every
 * difference observed in the scene is among them, and the restore leaves none.
 * What a request is said to ask for, before a scene is placed, covers them all
 * but those of the pass.
 */
describe("AutoMovieRenderInspectionEffect", (): void => {
  const empty: IAutoMovieInspectionRequest =
    AutoMovieRenderInspectionRequest.parseRequest(() => undefined);
  const min: IAutoMovieInspectionGrid.IFloorPoint = { x: 0, z: 0 };
  const max: IAutoMovieInspectionGrid.IFloorPoint = { x: 1, z: 1 };

  /** Everything a guide pass changes besides objects of its own. */
  const pass: number = MATERIAL | VISIBILITY;

  const cases: [string, Partial<IAutoMovieInspectionRequest>, number][] = [
    ["nothing", {}, 0],
    ["a stroke width", { stroke: 5 }, 0],
    ["marks through surfaces", { xray: true }, 0],
    ["a grid without its marks", { grid: { min, max, y: 0, step: 1 } }, 0],
    ["a pick", { pick: [{ u: 0.5, v: 0.5 }] }, 0],
    ["a label", { label: ["hero"] }, SCREEN],
    ["a selection of everything", { parts: ["hero", "prop"] }, 0],
    ["a selection", { parts: ["hero"] }, VISIBILITY],
    ["a hidden part", { hide: ["prop"] }, VISIBILITY],
    ["hidden surfaces", { surface: false }, VISIBILITY],
    ["the clay shade", { shade: "clay" }, MATERIAL],
    ["the faces shade", { shade: "faces" }, MATERIAL],
    ["the depth pass", { shade: "depth" }, pass],
    ["the normal pass", { shade: "normal" }, pass],
    ["the albedo pass", { shade: "albedo" }, pass],
    ["the mask pass", { shade: "mask" }, pass],
    ["the outline pass", { shade: "outline" }, pass | ADDED],
    ["the pose pass", { shade: "pose", settings: { pose: "bone-segments" } }, pass | ADDED],
    ["a colour", { color: [{ pattern: "hero", color: 0xff0000 }] }, MATERIAL],
    [
      "a drawn grid",
      { marks: ["grid"], grid: { min, max, y: 0, step: 1 } },
      ADDED,
    ],
    [
      "an underlay",
      { underlay: { kind: "corners", name: "plan", min, max, y: 0, opacity: 1 } },
      ADDED,
    ],
    [
      "a section",
      { section: { point: { x: 0.2, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } } },
      GEOMETRY,
    ],
    [
      "a section of a selection",
      {
        hide: ["prop"],
        section: { point: { x: 0.2, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
      },
      GEOMETRY | VISIBILITY,
    ],
  ];

  for (const [name, patch, effects] of cases)
    test(`states the effects of ${name}`, (): void => {
      const scene: THREE.Scene = stage();
      const observe: () => number = observeSceneChange(scene);
      const plan: THREE.DataTexture = new THREE.DataTexture(
        new Uint8Array(4),
        1,
        1,
      );
      const handle: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene,
          request: { ...empty, ...patch },
          references: { plan },
        });
      try {
        assert.equal(handle.effects, effects);
        if (patch.shade === undefined)
          assert.equal(
            handle.effects & ~readRequestEffects({ ...empty, ...patch }),
            0,
          );
        assert.equal(observe() & ~handle.effects, 0);
      } finally {
        handle.restore();
        plan.dispose();
      }
      assert.equal(handle.effects, 0);
      assert.equal(observe(), 0);
    });

  test("states added marks only while there are some", (): void => {
    const scene: THREE.Scene = stage();
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene,
        request: { ...empty, marks: ["contact"] },
        markKinds: ["contact"],
        marks: [],
      });
    assert.equal(handle.effects, 0);
    handle.update([
      InspectionScene.mark("hero/contact", "contact", 0x00c2a8, {
        type: "arrows",
        origins: [0, 0, 0],
        vectors: [0, 1, 0],
      }),
    ]);
    assert.equal(handle.effects, ADDED);
    handle.update([]);
    assert.equal(handle.effects, 0);
    handle.restore();
  });
});

/** Two named boxes beside a two-bone skeleton. */
function stage(): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  for (const [name, x] of [
    ["hero", 0],
    ["prop", 2],
  ] as const) {
    const box: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial(),
    );
    box.name = name;
    box.position.x = x;
    scene.add(box);
  }
  const hip: THREE.Bone = new THREE.Bone();
  const knee: THREE.Bone = new THREE.Bone();
  knee.position.y = -0.5;
  hip.add(knee);
  scene.add(hip);
  return scene;
}
