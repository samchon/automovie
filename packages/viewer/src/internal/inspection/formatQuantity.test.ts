import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { formatQuantity } from "./formatQuantity";

describe("formatQuantity", (): void => {
  test("prints two values one resolution apart differently", (): void => {
    for (const resolution of [2, 1, 0.5, 0.0208, 0.001, 1 / 480, 3e-7])
      for (let step: number = 0; step < 50; ++step)
        assert.notEqual(
          formatQuantity(step * resolution, { resolution }),
          formatQuantity((step + 1) * resolution, { resolution }),
          `${step} at ${resolution}`,
        );
  });

  test("prints a length in the unit its resolution needs", (): void => {
    // A pixel at 0.03 m through 40 degrees at 1080 pixels is 0.00002 m.
    assert.equal(formatQuantity(0.00124, { unit: "m", resolution: 2e-5 }), "1.24 mm");
    // A pixel at 500 m through the same lens is 0.34 m.
    assert.equal(formatQuantity(500.123456, { unit: "m", resolution: 0.34 }), "500.1 m");
    assert.equal(formatQuantity(1.2344, { unit: "m", resolution: 0.001 }), "1.234 m");
    assert.equal(formatQuantity(0.0000021, { unit: "m", resolution: 1e-7 }), "2.1 µm");
    assert.equal(formatQuantity(3, { unit: "bar", resolution: 1e-5 }), "3 bar");
  });

  test("takes the fewest places whose step the resolution reaches", (): void => {
    const cases: readonly (readonly [value: number, resolution: number, text: string])[] = [
      [1.26, 0.1, "1.3"],
      [1.26, 0.09, "1.26"],
      // 0.3 - 0.2 is a rounding residue below a tenth.
      [1.26, 0.3 - 0.2, "1.3"],
      [1.26, 0.999, "1.3"],
      [1.26, 1, "1"],
      [-2.75, 0.1, "-2.8"],
      [1_234_567.891, 1_000, "1234568"],
    ];
    for (const [value, resolution, text] of cases)
      assert.equal(formatQuantity(value, { resolution }), text, `${value} at ${resolution}`);
  });

  test("keeps the zeros of a readout and drops those of a sentence", (): void => {
    assert.equal(formatQuantity(2, { resolution: 0.01, steady: true }), "2.00");
    assert.equal(formatQuantity(2, { resolution: 0.01 }), "2");
  });

  test("prints six significant digits of a value whose resolution is unknown", (): void => {
    assert.equal(formatQuantity(0.30000000000000004, { unit: "m" }), "0.3 m");
    assert.equal(formatQuantity(1234567.891), "1234570");
    assert.equal(formatQuantity(0.000000123456789), "0.000000123457");
  });

  test("prints no negative zero", (): void => {
    assert.equal(formatQuantity(-0), "0");
    assert.equal(formatQuantity(-1e-17, { resolution: 0.001 }), "0");
    assert.equal(formatQuantity(-0.0004, { resolution: 0.001, steady: true }), "0.000");
  });

  test("names an open bound in words", (): void => {
    assert.equal(formatQuantity(Infinity), "infinite");
    assert.equal(formatQuantity(-Infinity), "-infinite");
  });

  test("writes the number as the page's language does", (): void => {
    assert.equal(formatQuantity(1234.5, { resolution: 0.1, locale: "de" }), "1234,5");
  });
});
