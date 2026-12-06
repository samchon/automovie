import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/IAutoMovieRenderSectionRenderer";
import { applyRenderInspection } from "../inspection-identity/applyRenderInspection";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";
import { restoreDrawPlacement } from "./restoreDrawPlacement";

describe("restoreDrawPlacement", (): void => {
  test("ends the applied inspection, restoring what it changed, and forgets it", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(
      new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial()),
    );
    scene.updateMatrixWorld(true);
    const renderer: IAutoMovieRenderSectionRenderer = {
      localClippingEnabled: false,
    };
    const placement: IDrawPlacement = createDrawPlacement(
      "hero",
      {
        scene,
        camera: new THREE.PerspectiveCamera(),
        durationSeconds: 1,
        fps: 24,
        width: 320,
        height: 180,
        seek: async (): Promise<void> => {},
        dispose: (): void => {},
      },
      renderer,
    );
    placement.applied = applyRenderInspection({
      scene,
      request: parseInspectionRequest((key: string): string | undefined =>
        key === "section" ? "x:0.2" : undefined,
      ),
      renderer,
    });
    assert.equal(renderer.localClippingEnabled, true);

    restoreDrawPlacement(placement);
    assert.equal(renderer.localClippingEnabled, false);
    assert.equal(placement.applied, null);
  });

  test("does nothing when no inspection is applied", (): void => {
    const renderer: IAutoMovieRenderSectionRenderer = {
      localClippingEnabled: true,
    };
    const placement: IDrawPlacement = createDrawPlacement(
      "hero",
      {
        scene: new THREE.Scene(),
        camera: new THREE.PerspectiveCamera(),
        durationSeconds: 1,
        fps: 24,
        width: 320,
        height: 180,
        seek: async (): Promise<void> => {},
        dispose: (): void => {},
      },
      renderer,
    );
    restoreDrawPlacement(placement);
    assert.equal(placement.applied, null);
    assert.equal(renderer.localClippingEnabled, true);
  });
});
