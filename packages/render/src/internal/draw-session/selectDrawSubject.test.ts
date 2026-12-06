import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectDrawSubject } from "./selectDrawSubject";

describe("selectDrawSubject", (): void => {
  test("takes the named subject, or the only one when none is named", (): void => {
    assert.equal(selectDrawSubject(["ann", "bob"], "bob"), "bob");
    assert.equal(selectDrawSubject(["ann"], null), "ann");
  });

  test("refuses a module that offers no subject", (): void => {
    assert.throws((): string => selectDrawSubject([], "ann"), {
      message: "The draw page's subject module offers no subject",
    });
  });

  test("lists every offered name when several are offered and none is named", (): void => {
    assert.throws((): string => selectDrawSubject(["ann", "bob"], null), {
      message:
        "The draw page offers several subjects, so one must be named: ann, bob",
    });
  });

  test("lists every offered name for a name the module does not offer", (): void => {
    assert.throws((): string => selectDrawSubject(["ann", "bob"], "cy"), {
      message: 'The draw page offers no subject "cy"; it offers ann, bob',
    });
  });
});
