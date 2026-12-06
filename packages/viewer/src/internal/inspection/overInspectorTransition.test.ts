import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IInspectorTransition } from "./IInspectorTransition";
import { overInspectorTransition } from "./overInspectorTransition";

describe("overInspectorTransition", (): void => {
  test("draws the overlay only while a compositor paints the picture", (): void => {
    const drawn: [THREE.WebGLRenderer, THREE.Camera][] = [];
    const transition: IInspectorTransition = {
      displays: {
        overlay: new THREE.Scene(),
        hold: (): void => {},
        composite: (): void => {},
        over: (renderer: THREE.WebGLRenderer, camera: THREE.Camera): void => {
          drawn.push([renderer, camera]);
        },
        dispose: (): void => {},
      },
      composition: null,
      shown: null,
      compositor: null,
      disposed: false,
    };
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    overInspectorTransition(transition, camera);
    assert.deepEqual(drawn, []);
    // The recorded displays never call into the compositor.
    const compositor: THREE.WebGLRenderer = {} as THREE.WebGLRenderer;
    transition.compositor = compositor;
    overInspectorTransition(transition, camera);
    assert.equal(drawn.length, 1);
    assert.equal(drawn[0]![0], compositor);
    assert.equal(drawn[0]![1], camera);
  });
});
