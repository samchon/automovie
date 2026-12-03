import { AutoMovieEngineValidation } from "@automovie/engine";
import type { IAutoMovieConstraintViolation } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `validateRange` admits a scalar against independently open or closed
 * endpoints; the default interval is closed and the legacy form is open at the
 * lower end.
 *
 * Scenarios:
 *
 * 1. An open (0, 180) interval refuses 0, 180 and 181 at `$camera` with the
 *    expected text "(0, 180)", and accepts 0.001, 90 and 179.999.
 * 2. The default interval [0, 90] accepts 0 and 90; the legacy open-lower (0, 90]
 *    accepts 90; the refusal texts read "[0, 90]" for -1 and "(0, 90]" for 91.
 * 3. An unbounded maximum accepts the finite value 1 under either upper endpoint
 *    policy.
 * 4. Closed infinite endpoints admit every value, the infinities included; an open
 *    lower infinite end excludes -Infinity by IEEE order with one located
 *    diagnostic carrying the authored value.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers open and closed scalar bounds, interval text, values at machine extremes, and infinite values compared by IEEE order under unbounded endpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `validateRange` with explicit and default inclusivity. It checks rejection paths, diagnostic text, and preserved values, including infinite inputs when both bounds are infinite.
 * @evidence contracts/development/testing.md#independent-expectations The finite endpoints distinguish open from closed. Values -1 and 91 lie outside [0, 90]. Zero, both signed MAX_VALUE values and both infinities lie inside closed infinite bounds, and -Infinity is not above an open -Infinity end.
 */
export function test_engine_validation_range(): void {
  function camera(value: number): IAutoMovieConstraintViolation[] {
    const violations: IAutoMovieConstraintViolation[] = [];
    AutoMovieEngineValidation.validateRange(
      value,
      "$camera",
      0,
      180,
      "field",
      violations,
      false,
      false,
    );
    return violations;
  }
  for (const value of [0, 180, 181])
    TestValidator.predicate(
      `open refusal ${value}`,
      camera(value).some(
        (item: IAutoMovieConstraintViolation): boolean =>
          item.path === "$camera" && item.expected.includes("(0, 180)"),
      ),
    );
  for (const value of [0.001, 90, 179.999])
    TestValidator.equals(`open support ${value}`, camera(value), []);
  const violations: IAutoMovieConstraintViolation[] = [];
  AutoMovieEngineValidation.validateRange(
    0,
    "$default",
    0,
    90,
    "field",
    violations,
  );
  AutoMovieEngineValidation.validateRange(
    90,
    "$default",
    0,
    90,
    "field",
    violations,
  );
  AutoMovieEngineValidation.validateRange(
    90,
    "$spot",
    0,
    90,
    "field",
    violations,
    false,
  );
  TestValidator.equals("legacy equalities", violations, []);
  AutoMovieEngineValidation.validateRange(
    -1,
    "$default",
    0,
    90,
    "field",
    violations,
  );
  TestValidator.predicate(
    "default bracket",
    violations.some((item: IAutoMovieConstraintViolation): boolean =>
      item.expected.includes("[0, 90]"),
    ),
  );
  AutoMovieEngineValidation.validateRange(
    91,
    "$spot",
    0,
    90,
    "field",
    violations,
    false,
  );
  TestValidator.predicate(
    "legacy bracket",
    violations.some((item: IAutoMovieConstraintViolation): boolean =>
      item.expected.includes("(0, 90]"),
    ),
  );
  for (const inclusiveMax of [true, false]) {
    const unbounded: IAutoMovieConstraintViolation[] = [];
    AutoMovieEngineValidation.validateRange(
      1,
      "$unbounded",
      0,
      Infinity,
      "field",
      unbounded,
      true,
      inclusiveMax,
    );
    TestValidator.equals(`unbounded ${inclusiveMax}`, unbounded, []);
  }
  for (const value of [
    -Infinity,
    -Number.MAX_VALUE,
    0,
    Number.MAX_VALUE,
    Infinity,
  ]) {
    const findings: IAutoMovieConstraintViolation[] = [];
    AutoMovieEngineValidation.validateRange(
      value,
      "$unbounded",
      -Infinity,
      Infinity,
      "field",
      findings,
    );
    TestValidator.equals(
      `closed unbounded range admits ${value}`,
      findings,
      [],
    );
  }
  const open: IAutoMovieConstraintViolation[] = [];
  AutoMovieEngineValidation.validateRange(
    -Infinity,
    "$open",
    -Infinity,
    Infinity,
    "field",
    open,
    false,
    false,
  );
  TestValidator.predicate(
    "an open lower infinite end excludes its own endpoint by IEEE order",
    open.length === 1 &&
      open[0]!.kind === "range" &&
      open[0]!.path === "$open" &&
      open[0]!.expected === "field must be > -Infinity, but was -Infinity" &&
      Object.is(open[0]!.value, -Infinity),
  );
}
