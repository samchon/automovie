import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineQuaternion.rotateVector` refuses a non-finite input with an
 * error that names it, instead of recursing on it until the stack overflows: no
 * rescaling of its overflow recovery makes a NaN or an infinity finite (a NaN
 * from a flight pose fit overflowed the stack, campaign #4329).
 *
 * Scenarios:
 *
 * 1. A quaternion with a NaN component is refused with an `Error` that is not a
 *    `RangeError` and names the quaternion.
 * 2. A vector with an infinite component is refused likewise and names the
 *    vector.
 * 3. A finite vector that overflows the direct product is still recovered: a
 *    half turn about Y of `(MAX_VALUE, 0, 0)` is `(-MAX_VALUE, 0, 0)`.
 */
export function test_engine_math_quaternion_non_finite(): void {
  function refusal(q: IAutoMovieQuaternion, v: IAutoMovieVector3): unknown {
    try {
      AutoMovieEngineQuaternion.rotateVector(q, v);
    } catch (error: unknown) {
      return error;
    }
    return undefined;
  }
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    30,
  );

  // 1.
  const nan: unknown = refusal({ ...turn, x: NaN }, { x: 1, y: 2, z: 3 });
  TestValidator.predicate(
    "a NaN quaternion is refused by name",
    nan instanceof Error &&
      !(nan instanceof RangeError) &&
      nan.message.includes("quaternion (NaN"),
  );

  // 2.
  const infinite: unknown = refusal(turn, { x: Infinity, y: 0, z: 0 });
  TestValidator.predicate(
    "an infinite vector is refused by name",
    infinite instanceof Error &&
      !(infinite instanceof RangeError) &&
      infinite.message.includes("vector (Infinity"),
  );

  // 3.
  const half: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    180,
  );
  const far: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(half, {
    x: Number.MAX_VALUE,
    y: 0,
    z: 0,
  });
  TestValidator.predicate(
    `a finite overflow is still recovered (${far.x})`,
    far.x === -Number.MAX_VALUE,
  );
}
