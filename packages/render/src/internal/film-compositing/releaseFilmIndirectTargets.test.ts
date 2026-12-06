import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";
import { releaseFilmIndirectTargets } from "./releaseFilmIndirectTargets";

describe("releaseFilmIndirectTargets", (): void => {
  test("releases the depth texture and the three targets once and forgets them", (): void => {
    const stage: { targets: IFilmIndirectTargets | null } = { targets: null };
    const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 4, 4);
    const released: string[] = [];
    const depth: THREE.DepthTexture | null = targets.normal.depthTexture;
    depth?.addEventListener("dispose", (): void => void released.push("depth"));
    targets.normal.addEventListener("dispose", (): void => void released.push("normal"));
    targets.raw.addEventListener("dispose", (): void => void released.push("raw"));
    targets.visibility.addEventListener("dispose", (): void => void released.push("visibility"));
    releaseFilmIndirectTargets(stage);
    releaseFilmIndirectTargets(stage);
    assert.equal(stage.targets, null);
    assert.deepEqual(released.filter((name: string): boolean => name !== "depth"), ["normal", "raw", "visibility"]);
    assert.ok(released.includes("depth"));
  });
});
