import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDialogueMouthRecord } from "../dialogue-audio/createDialogueMouthRecord";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";
import { readDrawPlacementMouths } from "./readDrawPlacementMouths";

describe("readDrawPlacementMouths", (): void => {
  function placement(): IDrawPlacement {
    return createDrawPlacement(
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
      { localClippingEnabled: false },
    );
  }

  test("reads nothing for a subject that was never handed mouths", (): void => {
    assert.equal(readDrawPlacementMouths(placement()), undefined);
  });

  test("copies what the subject read since the last clear", (): void => {
    const placed: IDrawPlacement = placement();
    placed.spoken = createDialogueMouthRecord({ fps: 24, lines: [] });
    assert.deepEqual(readDrawPlacementMouths(placed), []);
    placed.spoken.mouths.jaw("ann", 0);
    assert.deepEqual(readDrawPlacementMouths(placed), [{ actor: "ann", jaw: 0 }]);
  });
});
