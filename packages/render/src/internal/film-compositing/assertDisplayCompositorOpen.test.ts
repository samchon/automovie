import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertDisplayCompositorOpen } from "./assertDisplayCompositorOpen";

describe("assertDisplayCompositorOpen", (): void => {
  test("admits an open compositor", (): void => {
    assertDisplayCompositorOpen({ resizing: undefined, disposed: false, disposalFailure: undefined });
  });

  test("throws the running retirement first, then a disposal failure, then that it is closed", (): void => {
    const resizing: Error = new Error("retiring");
    const failure: Error = new Error("lost");
    assert.throws(() => assertDisplayCompositorOpen({ resizing, disposed: true, disposalFailure: { error: failure } }), (error: unknown): boolean => error === resizing);
    assert.throws(() => assertDisplayCompositorOpen({ resizing: undefined, disposed: true, disposalFailure: { error: failure } }), (error: unknown): boolean => error === failure);
    assert.throws(
      () => assertDisplayCompositorOpen({ resizing: undefined, disposed: true, disposalFailure: undefined }),
      /^Error: This display compositor is disposed\.$/,
    );
  });
});
