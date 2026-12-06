import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/IAutoMovieRenderSectionRenderer";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";

describe("createDrawPlacement", (): void => {
  test("opens with no inspection, no framing and no mouths for the given subject", (): void => {
    const subject: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1,
      fps: 24,
      width: 320,
      height: 180,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };
    const renderer: IAutoMovieRenderSectionRenderer = {
      localClippingEnabled: false,
    };
    const placement: IDrawPlacement = createDrawPlacement(
      "hero",
      subject,
      renderer,
    );
    assert.equal(placement.name, "hero");
    assert.equal(placement.scene, subject);
    assert.equal(placement.renderer, renderer);
    assert.equal(placement.applied, null);
    assert.equal(placement.framings.size, 0);
    assert.equal(placement.spoken, null);
    assert.equal(placement.reusesPlacement, false);
    assert.equal(placement.seeks, 0);
    assert.equal(placement.settled, null);
  });
});
