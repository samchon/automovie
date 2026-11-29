import {
  AutoMovieEngineMotionRide,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRide,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionRide.base` carries a root on a moving site and leans it
 * by the inverted pendulum's balance angle against the site's horizontal
 * acceleration.
 *
 * Scenarios:
 *
 * 1. A site turned 90° about +Y at (5, 1, 0) carries an offset of (0, 0.5, 0.2) to
 *    (5.2, 1.5, 0), its rotation composed after the site's.
 * 2. A site braking at 4.9 m/s² along -Z (g = 9.8) leans the body by atan(0.5) =
 *    26.565° with a full share, and its up tips toward -Z; half the share gives
 *    half the angle.
 * 3. A purely vertical acceleration (a lift starting) and a still site lean
 *    nothing; a zero share rides rigidly.
 */
export function test_engine_motion_ride(): void {
  const g: number = 9.8;

  // 1. Carriage.
  const turned: IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.base({
    site: sample(
      { x: 5, y: 1, z: 0 },
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
      ZERO,
    ),
    offset: {
      position: { x: 0, y: 0.5, z: 0.2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    share: 1,
    gravity: g,
  });
  TestValidator.predicate(
    "the root rides the turned site",
    vclose(turned.root.position, { x: 5.2, y: 1.5, z: 0 }, 1e-12),
  );

  // 2. Braking lean.
  const braking: IAutoMovieMotionFrameSample = sample(
    ZERO,
    { x: 0, y: 0, z: 0, w: 1 },
    { x: 0, y: 0, z: -4.9 },
  );
  const full: IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.base({
    site: braking,
    offset: { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    share: 1,
    gravity: g,
  });
  const expected: number = (Math.atan(0.5) * 180) / Math.PI;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    full.lean,
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "full share leans atan(a/g) toward the acceleration",
    nclose(full.angle, expected, 1e-12) &&
      nclose(up.z, -Math.sin(Math.atan(0.5)), 1e-12) &&
      nclose(up.y, Math.cos(Math.atan(0.5)), 1e-12),
  );
  const half: IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.base({
    site: braking,
    offset: { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    share: 0.5,
    gravity: g,
  });
  TestValidator.predicate(
    "half share leans half the angle",
    nclose(half.angle, expected / 2, 1e-12),
  );

  // 3. No horizontal acceleration, or no response.
  for (const [label, acceleration, share] of [
    ["lift start", { x: 0, y: 2, z: 0 }, 1],
    ["still", ZERO, 1],
    ["rigid", { x: 3, y: 0, z: 0 }, 0],
  ] as const) {
    const result: IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.base(
      {
        site: sample(ZERO, { x: 0, y: 0, z: 0, w: 1 }, acceleration),
        offset: { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        share,
        gravity: g,
      },
    );
    TestValidator.predicate(
      `${label} leans nothing`,
      result.angle === 0 && result.lean.w === 1,
    );
  }
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function sample(
  position: IAutoMovieVector3,
  rotation: IAutoMovieMotionFrameSample["transform"]["rotation"],
  acceleration: IAutoMovieVector3,
): IAutoMovieMotionFrameSample {
  return {
    transform: { position, rotation },
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration,
  };
}
