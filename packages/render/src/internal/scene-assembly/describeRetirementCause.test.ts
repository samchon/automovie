import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeRetirementCause } from "./describeRetirementCause";

describe("describeRetirementCause", (): void => {
  test("reads an Error's message and coerces any other cause", (): void => {
    assert.equal(describeRetirementCause(new RangeError("lost")), "lost");
    assert.equal(describeRetirementCause(7), "7");
    assert.equal(describeRetirementCause(undefined), "undefined");
  });

  test("names a cause whose coercion throws instead of propagating", (): void => {
    const unprintable: object = {
      toString(): string {
        throw new Error("no text");
      },
    };
    assert.equal(describeRetirementCause(unprintable), "Unprintable retirement cause");
  });
});
