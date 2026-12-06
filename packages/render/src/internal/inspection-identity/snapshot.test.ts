import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILayerState } from "./ILayerState";
import { snapshot } from "./snapshot";

function state(surfaces: Map<string, unknown>): ILayerState {
  return { collected: { surfaces } } as unknown as ILayerState;
}

describe("snapshot", (): void => {
  test("treats a part without a surface as a snapshot", (): void => {
    assert.equal(snapshot(state(new Map()), "arm"), true);
  });

  test("reads a surface's own snapshot flag", (): void => {
    const surfaces = new Map<string, unknown>([["arm", { snapshot: true }], ["leg", { snapshot: false }], ["head", {}]]);
    assert.equal(snapshot(state(surfaces), "arm"), true);
    assert.equal(snapshot(state(surfaces), "leg"), false);
    assert.equal(snapshot(state(surfaces), "head"), false);
  });
});
