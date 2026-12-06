import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { videoStreamMap } from "./videoStreamMap";

describe("videoStreamMap", (): void => {
  test("maps the first video stream when none is named, else the named absolute stream", (): void => {
    assert.deepEqual([videoStreamMap(undefined), videoStreamMap(0), videoStreamMap(3)], ["0:v:0", "0:0", "0:3"]);
  });

  test("refuses a negative stream index", (): void => {
    assert.throws((): string => videoStreamMap(-1), { message: "A capture video stream index -1 is negative" });
  });
});
