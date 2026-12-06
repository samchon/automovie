import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evenCapturePlanSampling } from "./evenCapturePlanSampling";

describe("evenCapturePlanSampling", (): void => {
  /** A reader over fixed key texts. */
  function reader(
    values: Record<string, string>,
  ): (key: string) => string | null {
    return (key: string): string | null => values[key] ?? null;
  }

  test("defaults to the whole subject at five stills per second", (): void => {
    assert.deepEqual(evenCapturePlanSampling(reader({})), {
      kind: "even",
      from: 0,
      to: null,
      rate: 5,
    });
  });

  test("reads the given bounds and rate", (): void => {
    assert.deepEqual(
      evenCapturePlanSampling(reader({ from: "1", to: "2.5", rate: "10" })),
      { kind: "even", from: 1, to: 2.5, rate: 10 },
    );
  });

  test("refuses an end at or before the start", (): void => {
    assert.throws(
      (): unknown => evenCapturePlanSampling(reader({ from: "2", to: "2" })),
      { message: 'Capture to "2" is not a second after from (2)' },
    );
  });

  test("refuses a zero rate", (): void => {
    assert.throws(
      (): unknown => evenCapturePlanSampling(reader({ rate: "0" })),
      { message: 'Capture rate "0" is not a positive number of stills per second' },
    );
  });
});
