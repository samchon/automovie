import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/**
 * `rotateVectorInto` writes the rotated vector into the caller's record.
 *
 * Scenarios:
 *
 * 1. A quarter turn about +Z takes (1, 2, 3) to (-2, 1, 3), written into and
 *    returned as the given record.
 * 2. Every component equals `rotateVector`'s bit for bit, for an ordinary
 *    vector and one whose rotation overflows before recovery.
 * 3. The target may be the input vector.
 */
export function test_engine_math_rotate_vector_into(): void {
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 0, z: 1 },
    90,
  );
  // 1.
  const out: IAutoMovieVector3 = { x: 9, y: 9, z: 9 };
  const result: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVectorInto(
    turn,
    { x: 1, y: 2, z: 3 },
    out,
  );
  TestValidator.predicate(
    "the caller's record holds the rotation",
    result === out && vclose(out, { x: -2, y: 1, z: 3 }, 1e-12),
  );

  // 2. and 3.
  const skew: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 1, y: 2, z: -1 },
    73,
  );
  for (const v of [
    { x: 0.1, y: -2.3, z: 4.5 },
    { x: 1.7e308, y: -1.7e308, z: 1e308 },
  ]) {
    const expected: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      skew,
      v,
    );
    const own: IAutoMovieVector3 = { ...v };
    AutoMovieEngineQuaternion.rotateVectorInto(skew, own, own);
    TestValidator.predicate(
      "the components are rotateVector's",
      Object.is(own.x, expected.x) &&
        Object.is(own.y, expected.y) &&
        Object.is(own.z, expected.z),
    );
  }
}
