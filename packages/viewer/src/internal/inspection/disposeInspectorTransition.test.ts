import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
