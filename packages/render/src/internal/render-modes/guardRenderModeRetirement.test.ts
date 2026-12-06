import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGuardRenderModeRetirementAttempt } from "./IGuardRenderModeRetirementAttempt";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";

describe("guardRenderModeRetirement", (): void => {
  test("does nothing without an attempt and runs an attempt once, leaving no mark", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    guardRenderModeRetirement(scene);
    let runs: number = 0;
    guardRenderModeRetirement(scene, { run: (): void => void ++runs });
    assert.equal(runs, 1);
    assert.deepEqual(Object.keys(scene.userData), []);
    guardRenderModeRetirement(scene);
  });

  test("rethrows the primary failure after a clean retirement", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const cause: Error = new Error("setup");
    let runs: number = 0;
    assert.throws(
      (): void => guardRenderModeRetirement(scene, { run: (): void => void ++runs, primary: { error: cause } }),
      (error: unknown): boolean => error === cause,
    );
    assert.equal(runs, 1);
    guardRenderModeRetirement(scene);
  });

  test("lets a nested owner retire while refusing a plain re-entry", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const order: string[] = [];
    guardRenderModeRetirement(scene, {
      run: (): void => {
        order.push("outer");
        guardRenderModeRetirement(scene, { run: (): void => void order.push("nested") });
        assert.throws(
          (): void => guardRenderModeRetirement(scene),
          /^Error: The scene's pass resources are still being restored\.$/,
        );
      },
    });
    assert.deepEqual(order, ["outer", "nested"]);
  });

  test("keeps a failed retirement's cause and refuses every later pass with it", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const cause: Error = new Error("leaked target");
    const failing: IGuardRenderModeRetirementAttempt = {
      run: (): void => {
        throw cause;
      },
    };
    assert.throws((): void => guardRenderModeRetirement(scene, failing), (error: unknown): boolean => error === cause);
    let runs: number = 0;
    for (const attempt of [undefined, { run: (): void => void ++runs }])
      assert.throws(
        (): void => guardRenderModeRetirement(scene, attempt),
        (error: unknown): boolean => error === cause,
      );
    assert.equal(runs, 0);
  });

  test("joins the primary failure and the retirement failure in order", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const primary: Error = new Error("setup");
    const cause: Error = new Error("restore");
    const joined: (error: unknown) => boolean = (error: unknown): boolean =>
      error instanceof AggregateError && error.errors[0] === primary && error.errors[1] === cause;
    assert.throws(
      (): void =>
        guardRenderModeRetirement(scene, {
          run: (): void => {
            throw cause;
          },
          primary: { error: primary },
        }),
      joined,
    );
    assert.throws((): void => guardRenderModeRetirement(scene), joined);
  });
});
