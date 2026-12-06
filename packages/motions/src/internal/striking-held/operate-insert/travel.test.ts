import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { travel } from "./travel";

test("travels the insert depth in, and back out again when withdrawn", () => {
  assert.equal(travel({ depth: 0.03 } as Parameters<typeof travel>[0]), 0.03);
  assert.equal(travel({ depth: 0.03, withdraw: true } as Parameters<typeof travel>[0]), 0.06);
  assert.equal(travel({ depth: 0.03, withdraw: false } as Parameters<typeof travel>[0]), 0.03);
});
