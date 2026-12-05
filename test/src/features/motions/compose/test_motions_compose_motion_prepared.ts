import { TestValidator } from "@nestia/e2e";

import type { IMotionPreparedValue } from "../../../../../packages/motions/src/internal/phase-clock/IMotionPreparedValue";
import { motionPrepared } from "../../../../../packages/motions/src/internal/phase-clock/motionPrepared";
import { throwsError } from "../../internal/throwsError";

/**
 * A plan reads fresh input until preparation succeeds, then shares the
 * committed value until clearance or another preparation.
 *
 * Scenarios:
 *
 * 1. Cold reads rebuild, prepared reads preserve identity, and clearance
 *    makes the input observable again.
 * 2. A recursive build raises the supplied error.
 * 3. A failed replacement drops the old value and a successful retry commits.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names cold, provisional, committed and failed reads, plus scope exit and input changes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the value reader and preparation scope with an in-memory builder whose ordinal is observable.
 * @evidence contracts/development/testing.md#independent-expectations Counts exact builds from the declared calls and checks identity separately from the changing input.
 */
export function test_motions_compose_motion_prepared(): void {
  let builds: number = 0;
  const value: IMotionPreparedValue<IBuilt> = motionPrepared(
    (): IBuilt => ({ ordinal: ++builds }),
  );

  // 1. Cold reads.
  TestValidator.predicate(
    "cold reads build afresh",
    value.read().ordinal === 1 && value.read().ordinal === 2,
  );

  // 2. Prepared.
  const prepared: IBuilt = value.prepare();
  TestValidator.predicate(
    "reads return the prepared value",
    prepared.ordinal === 3 &&
      value.read() === prepared &&
      value.read() === prepared &&
      builds === 3,
  );

  // 3. Cleared.
  value.clear();
  TestValidator.predicate(
    "a clear builds again",
    value.read().ordinal === 4 && value.prepare().ordinal === 5,
  );

  // 4. Re-entry.
  const recursive: IMotionPreparedValue<IBuilt> = motionPrepared(
    (): IBuilt => recursive.read(),
    (): Error => new Error("read back while it is being built"),
  );
  TestValidator.predicate(
    "a build that reads itself throws",
    throwsError(() => recursive.read(), "read back while it is being built"),
  );

  let input: number = 1;
  const replacement = motionPrepared(() => {
    if (input < 0) throw new Error("invalid input");
    return { input };
  });
  const first = replacement.prepare();
  input = -1;
  TestValidator.predicate(
    "failed replacement drops the old value",
    throwsError(() => replacement.prepare(), "invalid input") &&
      throwsError(() => replacement.read(), "invalid input"),
  );
  input = 2;
  const second = replacement.prepare();
  TestValidator.predicate(
    "successful retry commits the current input",
    first.input === 1 && second.input === 2 && replacement.read() === second,
  );
}

/** A built value: the count of builds when it was made. */
interface IBuilt {
  /** The build's ordinal. */
  ordinal: number;
}
