import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import {
  AutoMovieRenderDrawPlacement,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "../../index";
import * as THREE from "three";

import { InspectionScene } from "../test/render/InspectionScene";

/**
 * Inspection binds the actual replacement graph before bounds or drawing.
 *
 * Scenarios:
 *
 * 1. Selecting one of two real meshes hides the other. A seek then replaces both
 *    meshes under the same names: the old masks are restored before placement
 *    and the new unselected mesh is hidden, not left on layer0.
 * 2. A new position changes the selected bounds to the independently authored box
 *    corners. Changing the request selects the other current mesh.
 * 3. Failed asynchronous placement leaves the previous scene state restored and no
 *    inspection overlay attached; no stale handle remains active.
 * 4. The declared contact kind is admitted on each replacement graph. Its two marks
 *    are drawn while the contact holds, go, then reappear at the same second when the
 *    capture seeks backwards.
 *
 */
test("binds the actual replacement graph before bounds, drawing and contact marks", async (): Promise<void> => {
  const scene: THREE.Scene = new THREE.Scene();
  const actors: THREE.Group = new THREE.Group();
  actors.name = "actors";
  scene.add(actors);
  let left: THREE.Mesh | undefined;
  let right: THREE.Mesh | undefined;
  let leftX: number = -1;
  let rightX: number = 1;
  let active: IAutoMovieRenderInspectionHandle | null = null;
  try {
    active = await AutoMovieRenderDrawPlacement.replaceInspection({
      previous: null,
      scene,
      request: InspectionScene.ask({ parts: ["actors/left"], marks: [] }),
      place,
    });
    assert.deepEqual(masks(), [1, 0]);
    const removed: THREE.Mesh = right!;
    leftX = -4;
    rightX = 4;
    active = await AutoMovieRenderDrawPlacement.replaceInspection({
      previous: active,
      scene,
      request: InspectionScene.ask({ parts: ["actors/left"], marks: [] }),
      place,
    });
    assert.notEqual(removed, right);
    assert.equal(removed.layers.mask, 1);
    assert.deepEqual(masks(), [1, 0]);
    assert.deepEqual(widthOf(active), [-4.5, -3.5]);
    assert.deepEqual(active.selected, ["actors/left"]);
    rightX = 5;
    active = await AutoMovieRenderDrawPlacement.replaceInspection({
      previous: active,
      scene,
      request: InspectionScene.ask({ parts: ["actors/right"], marks: [] }),
      place,
    });
    assert.deepEqual(masks(), [0, 1]);
    assert.deepEqual(widthOf(active), [4.5, 5.5]);
    const previous: IAutoMovieRenderInspectionHandle = active;
    active = null;
    // The placement's own failure must propagate; any other error is a crash.
    await assert.rejects(
      AutoMovieRenderDrawPlacement.replaceInspection({
        previous,
        scene,
        request: InspectionScene.ask({ parts: ["actors/left"], marks: [] }),
        place: async (): Promise<readonly IAutoMovieMark[]> => {
          assert.deepEqual(masks(), [1, 1]);
          throw new Error("authored placement failure");
        },
      }),
      { message: "authored placement failure" },
    );
    assert.deepEqual(masks(), [1, 1]);
    assert.equal(scene.children.length, 1);

    const subject: Pick<IAutoMovieRenderDrawScene, "scene" | "markKinds"> = {
      scene,
      markKinds: ["contact"],
    };
    function contactsAt(seconds: number): IAutoMovieMark[] {
      if (seconds < 1 || seconds >= 1.25) return [];
      return ([["actors/left", 1], ["actors/right", -1]] as const).map(
        ([path, y]): IAutoMovieMark => ({
          path, kind: "contact", label: "contact force", color: 0x00c2a8,
          shape: { type: "arrows", origins: [0, 0, 0], vectors: [0, y, 0] },
          flagged: false, anchor: null,
        }),
      );
    }
    // One contact draws the force on each of its two colliders.
    for (const [seconds, count] of [
      [0.75, 0],
      [1, 2],
      [1.25, 0],
      [1, 2],
    ] as const) {
      active = await AutoMovieRenderDrawPlacement.replaceInspection({
        ...subject,
        previous: active,
        request: InspectionScene.ask({ marks: ["contact"] }),
        place: async (): Promise<IAutoMovieMark[]> => {
          await place();
          return contactsAt(seconds);
        },
      });
      assert.deepEqual(active.legend.find(
          (entry: IAutoMovieInspectionLegendEntry): boolean =>
            entry.label === "contact force",
        )?.count ?? 0,
        count,
      );
    }
  } finally {
    active?.restore();
    for (const mesh of [left, right]) if (mesh !== undefined) release(mesh);
  }

  /** The layers of the current left and right mesh; one is drawn, zero is hidden. */
  function masks(): (number | undefined)[] {
    return [left?.layers.mask, right?.layers.mask];
  }

  /** The least and greatest X of what is selected. */
  function widthOf(handle: IAutoMovieRenderInspectionHandle): (number | undefined)[] {
    const bounds: ReturnType<IAutoMovieRenderInspectionHandle["bounds"]> = handle.bounds(null);
    return [bounds?.min.x, bounds?.max.x];
  }

  /** The real subject replaces its objects while preserving semantic paths. */
  async function place(): Promise<readonly IAutoMovieMark[]> {
    if (left !== undefined && right !== undefined) {
      assert.deepEqual(masks(), [1, 1]);
      actors.remove(left, right);
      release(left);
      release(right);
    }
    left = box("left", leftX);
    right = box("right", rightX);
    actors.add(left, right);
    scene.updateMatrixWorld(true);
    return [];
  }
});

/** An independently authored unit box with ordinary layer0 membership. */
function box(name: string, x: number): THREE.Mesh {
  const mesh: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  mesh.name = name;
  mesh.position.x = x;
  return mesh;
}

/** Release only the fixture's owned buffers and appearance. */
function release(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const materials: THREE.Material[] = [mesh.material].flat();
  for (const material of materials) material.dispose();
}
