import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameRecordedCaptureSample } from "./sameRecordedCaptureSample";

describe("sameRecordedCaptureSample", (): void => {
  test("matches one film second with one shot clock", (): void => {
    assert.equal(
      sameRecordedCaptureSample({ filmTime: 1.25 }, { filmTime: 1.25, outputFrame: 5 }),
      true,
    );
    assert.equal(
      sameRecordedCaptureSample(
        { filmTime: 2, shot: { path: "a", time: 1 } },
        { filmTime: 2, shot: { path: "a", time: 1 } },
      ),
      true,
    );
  });

  test("refuses another second or a shot clock on one side only", (): void => {
    assert.equal(
      sameRecordedCaptureSample({ filmTime: 1 }, { filmTime: 1.25 }),
      false,
    );
    assert.equal(
      sameRecordedCaptureSample(
        { filmTime: 2, shot: { path: "a", time: 1 } },
        { filmTime: 2 },
      ),
      false,
    );
  });

  test("refuses a retimed shot at the same film second", (): void => {
    assert.equal(
      sameRecordedCaptureSample(
        { filmTime: 2, shot: { path: "a", time: 1 } },
        { filmTime: 2, shot: { path: "a", time: 1.5 } },
      ),
      false,
    );
  });
});
