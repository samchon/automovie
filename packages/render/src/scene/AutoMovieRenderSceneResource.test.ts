import { AutoMovieRenderSceneResource } from "@automovie/render";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

test("reports one retirement failure directly or groups several with their messages", () => {
  const first: Error = new Error("a");
  const second: Error = new Error("b");
  const retireFirst: () => never = (): never => { throw first; };
  const retireSecond: () => never = (): never => { throw second; };

  assert.throws(
    () => AutoMovieRenderSceneResource.reportRetirement([retireFirst]),
    (error: unknown): boolean => error === first,
  );
  assert.throws(
    () => AutoMovieRenderSceneResource.reportRetirement([retireFirst, retireSecond]),
    (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.message, "Resource retirement failed: a; b");
      assert.equal(error.errors.length, 2);
      assert.equal(error.errors[0], first);
      assert.equal(error.errors[1], second);
      return true;
    },
  );
});
