import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRecoveryCancellation } from "./IRecoveryCancellation";
import { pollRecoveryCancellation } from "./pollRecoveryCancellation";

describe("cooperative recovery cancellation", (): void => {
  test("records the current probe result and leaves the callback outside a completed poll", (): void => {
    let calls: number = 0;
    const state: IRecoveryCancellation = {
      probe(): boolean {
        assert.equal(state.callback, true);
        return ++calls === 1;
      },
      requested: false,
      callback: false,
    };
    assert.equal(pollRecoveryCancellation(state), true);
    assert.equal(state.requested, true);
    assert.equal(state.callback, false);
    assert.equal(pollRecoveryCancellation(state), false);
    assert.equal(state.requested, false);
    assert.equal(calls, 2);
  });

  test("clears a prior request when there is no probe", (): void => {
    const state: IRecoveryCancellation = { probe: undefined, requested: true, callback: false };
    assert.equal(pollRecoveryCancellation(state), false);
    assert.deepEqual(state, { probe: undefined, requested: false, callback: false });
  });

  test("preserves a thrown probe by identity and leaves its origin visible", (): void => {
    const refusal: Error = new Error("caller refusal");
    const state: IRecoveryCancellation = {
      probe(): never {
        throw refusal;
      },
      requested: false,
      callback: false,
    };
    assert.throws(() => pollRecoveryCancellation(state), (error: unknown): boolean => error === refusal);
    assert.equal(state.callback, true);
    assert.equal(state.requested, false);
  });
});
