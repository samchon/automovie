import { createCaptureRequest } from "../../../../../tooling/test-runner/src/support/viewer/createCaptureRequest";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readInspectorAddress } from "./readInspectorAddress";

describe("readInspectorAddress", (): void => {
  test("reads a query with or without its leading question mark", (): void => {
    const expected = createCaptureRequest({ sampling: { kind: "at", seconds: [1] } });
    for (const query of ["at=1", "?at=1"]) assert.deepEqual(readInspectorAddress(query), expected);
  });

  test("names the invalid, empty or repeated query key", (): void => {
    for (const [query, message] of [
      ["colour=1", /"colour"/],
      ["views=", /views/],
      ["?parts=hero/**&unknown=1", /"unknown"/],
      ["?shade=clay&shade=faces", /"shade".*twice/],
    ] as const)
      assert.throws(() => readInspectorAddress(query), message);
  });
});
