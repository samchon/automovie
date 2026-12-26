import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionView,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import * as THREE from "three";

import { frameInspectorView } from "./frameInspectorView";
import { holdInspectorView } from "./holdInspectorView";

describe("inspector fixed views", (): void => {
  const viewed: IAutoMovieInspectionCamera = {
    view: "film",
    projection: "perspective",
    position: { x: 0, y: 0, z: 10 },
    target: { x: 0, y: 0, z: 9 },
    up: { x: 0, y: 1, z: 0 },
    fovDeg: 60,
    metresPerPixel: null,
    near: 0.1,
    far: 100,
  };

  /** A 2 m cube at the origin beside another 6 m away. */
  function scene(): THREE.Scene {
    const root: THREE.Scene = new THREE.Scene();
    for (const [name, x] of [["near", 0], ["far", 6]] as const) {
      const mesh: THREE.Mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshBasicMaterial(),
      );
      mesh.name = name;
      mesh.position.x = x;
      root.add(mesh);
    }
    root.updateMatrixWorld(true);
    return root;
  }

  function live(parts: string[]): {
    viewed: ReadonlyMap<string, IAutoMovieInspectionCamera>;
    instance: IAutoMovieRenderDrawScene;
    inspection: IAutoMovieRenderInspectionHandle;
  } {
    const root: THREE.Scene = scene();
    return {
      viewed: new Map([
        [viewed.view, viewed],
        ["left", { ...viewed, view: "left", position: { x: -10, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } }],
      ]),
      instance: {
        scene: root,
        camera: new THREE.PerspectiveCamera(60, 1, 0.1, 100),
        ...{ width: 100, height: 100, durationSeconds: 1, fps: 24 },
        seek: async (): Promise<void> => {},
        dispose: (): void => {},
      },
      inspection: AutoMovieRenderInspection.apply({
        scene: root,
        request: {
          ...AutoMovieRenderInspectionRequest.parseRequest((): null => null),
          parts,
        },
      }),
    };
  }

  function targetOf(text: string): IAutoMovieVector3 {
    const view: IAutoMovieInspectionView =
      AutoMovieRenderInspectionRequest.parseView(text);
    if (view.type !== "fixed") assert.fail(text);
    return view.target;
  }

  test("has no camera to keep or move before a picture is drawn", (): void => {
    assert.equal(holdInspectorView(undefined).success, false);
    assert.equal(frameInspectorView(undefined).success, false);
    // One of several views may not have been drawn.
    assert.equal(holdInspectorView(live([]), "top").success, false);
  });

  test("keeps and moves the camera of the view it is asked for", (): void => {
    const held = holdInspectorView(live([]), "left");
    if (!held.success) assert.fail(held.reason);
    assert.equal(held.view, "-10,0,0:0,0,0");
    const framed = frameInspectorView(live(["!near"]), "left");
    if (!framed.success) assert.fail(framed.reason);
    const view: IAutoMovieInspectionView =
      AutoMovieRenderInspectionRequest.parseView(framed.view);
    if (view.type !== "fixed") assert.fail(framed.view);
    assert.deepEqual(view.target, { x: 0, y: 0, z: 0 });
    assert.ok(view.position.x < 0 && Math.abs(view.position.z) < 1e-9);
  });

  test("keeps the film camera with its target at the depth of what is drawn", (): void => {
    const held = holdInspectorView(live([]));
    if (!held.success) assert.fail(held.reason);
    assert.equal(held.view, "0,0,10:0,0,0");
  });

  test("neither keeps nor moves a camera of a subject drawn only as composed", (): void => {
    for (const move of [holdInspectorView, frameInspectorView])
      for (const asComposed of [true, false]) {
        const now: ReturnType<typeof live> = live([]);
        now.instance.asComposed = asComposed;
        const answer = move(now);
        assert.equal(answer.success, !asComposed);
        if (!answer.success) assert.match(answer.reason, /only as composed/u);
      }
  });

  test("frames the selection, or everything drawn without one", (): void => {
    const selected = frameInspectorView(live(["!far"]));
    if (!selected.success) assert.fail(selected.reason);
    assert.deepEqual(targetOf(selected.view), { x: 6, y: 0, z: 0 });
    const all = frameInspectorView(live([]));
    if (!all.success) assert.fail(all.reason);
    assert.deepEqual(targetOf(all.view), { x: 3, y: 0, z: 0 });
  });
});
