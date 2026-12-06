import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encodeRecoveryDiagnosticNumber } from "./encodeRecoveryDiagnosticNumber";

describe("encodeRecoveryDiagnosticNumber", (): void => {
  test("round-trips finite and unavailable numerical diagnostics distinctly", (): void => {
    assert.deepStrictEqual(
      [
        encodeRecoveryDiagnosticNumber(3.5),
        encodeRecoveryDiagnosticNumber(-0.25),
      ],
      [3.5, -0.25],
      "finite values",
    );
    assert.equal(
      encodeRecoveryDiagnosticNumber(Number.MAX_VALUE) ===
        Number.MAX_VALUE &&
        encodeRecoveryDiagnosticNumber(-Number.MAX_VALUE) ===
          -Number.MAX_VALUE &&
        Object.is(encodeRecoveryDiagnosticNumber(-0), -0),
      true,
      "finite extremes and signed zero are kept",
    );
    const overflow: number = 1e308 * 10;
    assert.deepStrictEqual(
      [
        encodeRecoveryDiagnosticNumber(overflow),
        encodeRecoveryDiagnosticNumber(-overflow),
      ],
      ["+Infinity", "-Infinity"],
      "overflowed values",
    );
    assert.deepStrictEqual(
      JSON.parse(
        JSON.stringify([
          encodeRecoveryDiagnosticNumber(NaN),
          null,
        ]),
      ),
      ["NaN", null],
      "computed NaN survives a JSON round trip independently of an unavailable value",
    );
  });
});
