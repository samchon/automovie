import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { allocateFilmTargets } from "./allocateFilmTargets";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmTargets } from "./IFilmTargets";
import { releaseFilmResponseTargets } from "./releaseFilmResponseTargets";

describe("releaseFilmResponseTargets", (): void => {
  test("releases the linear frame, every pyramid level and both targets of every kernel, once", (): void => {
    const stage: { targets: IFilmTargets | null } = { targets: allocateFilmTargets(64, 64) };
    const targets: IFilmTargets = stage.targets!;
    const all: THREE.WebGLRenderTarget[] = [
      targets.linear,
      ...targets.pyramid,
      ...targets.kernels.flatMap((kernel: IFilmKernelTargets): THREE.WebGLRenderTarget[] => [kernel.across, kernel.output]),
    ];
    const released: Set<THREE.WebGLRenderTarget> = new Set();
    let count: number = 0;
    for (const target of all)
      target.addEventListener("dispose", (): void => {
        released.add(target);
        ++count;
      });
    releaseFilmResponseTargets(stage);
    releaseFilmResponseTargets(stage);
    assert.equal(stage.targets, null);
    assert.equal(released.size, new Set(all).size);
    assert.equal(count, all.length);
  });
});
