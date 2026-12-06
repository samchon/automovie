import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertUnique } from "./assertUnique";

test("accepts distinct ids and refuses the first repeated one by kind", () => {
  assertUnique("cue", ["a", "b", "c"]);
  assertUnique("cue", []);
  assert.throws(() => assertUnique("line", ["a", "b", "a", "b"]), {
    message: 'Film sound declares line id "a" more than once.',
  });
});
