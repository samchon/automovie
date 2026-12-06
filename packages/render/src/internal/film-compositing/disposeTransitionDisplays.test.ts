import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTransitionDisplays } from "./createTransitionDisplays";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";
import type { ITransitionDisplays } from "./ITransitionDisplays";

describe("disposeTransitionDisplays", (): void => {
  test("releases every held copy, the replay program and quad, and closes both compositors", (): void => {
    const displays: ITransitionDisplays = createTransitionDisplays();
    const log: string[] = [];
    const first: THREE.FramebufferTexture = new THREE.FramebufferTexture(2, 2);
    const third: THREE.FramebufferTexture = new THREE.FramebufferTexture(2, 2);
    displays.copies[0] = first;
    displays.copies[2] = third;
    first.addEventListener("dispose", (): void => void log.push("copy0"));
    third.addEventListener("dispose", (): void => void log.push("copy2"));
    displays.material.addEventListener("dispose", (): void => void log.push("material"));
    displays.quad.geometry.addEventListener("dispose", (): void => void log.push("geometry"));
    disposeTransitionDisplays(displays);
    assert.deepEqual(log, ["copy0", "copy2", "material", "geometry"]);
    assert.equal(displays.copies.length, 0);
    assert.deepEqual([displays.fade.disposed, displays.dissolve.disposed], [true, true]);
  });
});
