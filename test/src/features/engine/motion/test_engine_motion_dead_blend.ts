import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Dead blending integrates the outgoing velocity through a cut.
 *
 * Scenarios:
 *
 * 1. A translating and turning frame keeps its cut rates and fades halfway
 *    after one velocity halflife.
 * 2. A sparse pose keeps its root velocity and reaches the live pose on time.
 * 3. Reading backward reproduces the same interior sample.
 */
export function test_engine_motion_dead_blend(): void {
  const zero = { x: 0, y: 0, z: 0 };
  const identity = { ...zero, w: 1 };
  const transform: IAutoMovieRigidTransform = {
    position: zero,
    rotation: identity,
  };
  const velocity = { ...zero, x: 2 };
  const angularVelocity = { ...zero, z: 1 };
  const at = AutoMovieEngineMotionSampling.prepareDeadTransform({
    source: { transform, velocity, angularVelocity, acceleration: zero },
    duration: 2,
    halflife: 1,
  });
  const target = { ...transform, position: { ...zero, x: 4 } };
  const dt = 1e-6;
  TestValidator.predicate("cut position", nclose(at(0, target).position.x, 0));
  TestValidator.predicate(
    "cut speed",
    nclose(at(dt, target).position.x / dt, 2, 1e-5),
  );
  TestValidator.predicate(
    "cut spin",
    nclose((2 * at(dt, target).rotation.z) / dt, 1, 1e-5),
  );
  const middle = 2 + 0.5 / Math.LN2;
  TestValidator.predicate(
    "integrated half fade",
    nclose(at(1, target).position.x, middle),
  );
  TestValidator.predicate(
    "terminal position",
    nclose(at(2, target).position.x, 4),
  );
  TestValidator.predicate("replay", nclose(at(1, target).position.x, middle));
  const pose: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
  const shown = AutoMovieEngineMotionSampling.prepareDeadBlend({
    source: {
      pose: {
        ...pose,
        joints: [{ bone: "head", flexion: 40, abduction: null, twist: null }],
      },
      velocity: {
        linear: velocity,
        angular: angularVelocity,
        joints: [],
        spins: [],
      },
    },
    duration: 2,
    halflife: 1,
  });
  const incoming = {
    ...pose,
    root: {
      translation: target.position,
      rotation: identity,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  TestValidator.predicate(
    "pose root",
    nclose(shown(1, incoming).root!.translation.x, middle),
  );
  TestValidator.predicate(
    "source-only joint fades",
    nclose(shown(1, incoming).joints[0]!.flexion!, 20),
  );
  TestValidator.predicate(
    "pose enters",
    nclose(shown(2, incoming).root!.translation.x, 4),
  );
}
