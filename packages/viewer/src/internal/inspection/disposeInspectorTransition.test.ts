import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IInspectorTransition } from "./IInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";

describe("disposeInspectorTransition", (): void => {
  test("marks the transition disposed before releasing its held layers", (): void => {
    const seen: boolean[] = [];
    const transition: IInspectorTransition = {
      displays: {
        overlay: new THREE.Scene(),
        hold: (): void => {},
        composite: (): void => {},
        over: (): void => {},
        dispose: (): void => {
          seen.push(transition.disposed);
        },
      },
      composition: null,
      shown: null,
      compositor: null,
      disposed: false,
    };
    disposeInspectorTransition(transition);
    assert.deepEqual(seen, [true]);
    assert.equal(transition.disposed, true);
  });
});
