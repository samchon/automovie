import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { createCaptureRequest } from "../../../../../tooling/test-runner/src/support/viewer/createCaptureRequest";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectorAddress } from "./formatInspectorAddress";
import { readInspectorAddress } from "./readInspectorAddress";

describe("formatInspectorAddress", (): void => {
  test("writes nothing for the default request", (): void => {
    assert.equal(formatInspectorAddress(createCaptureRequest()), "");
  });

  test("writes a readable request address without losing escaped values", (): void => {
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest(
      { subject: "a&b c" },
      { parts: ["hero/**", "prop"], color: [{ pattern: "hero/arm", color: 0xff8800 }] },
    );
    const address: string = formatInspectorAddress(request);
    assert.ok(address.includes("subject=a%26b%20c"));
    assert.ok(address.includes("parts=hero/**,prop"));
    assert.ok(address.includes("color=hero/arm=ff8800"));
    assert.deepEqual(readInspectorAddress(address), request);
  });
});
