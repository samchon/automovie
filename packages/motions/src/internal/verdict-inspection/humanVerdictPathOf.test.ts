import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanVerdictPathOf } from "./humanVerdictPathOf";

describe("humanVerdictPathOf", () => {
  test("reads a performer's entity path and refuses a performer the film does not place", () => {
    assert.equal(humanVerdictPathOf({ ann: "/cast/ann" }, "ann"), "/cast/ann");
    assert.throws(() => humanVerdictPathOf({ ann: "/cast/ann" }, "bob"), /no entity path for performer bob/);
  });
});
