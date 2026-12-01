import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A `turn` frame target turns another target's frame about the line through
 * two targets' origins, all read at the same second.
 *
 * Scenarios:
 *
 * 1. A frame at (1, 0, 0) turned 90 degrees about the line from the origin
 *    toward (0, 1, 0), the +Y axis, stands at (0, 0, -1), its rotation turned
 *    the same 90 degrees about +Y.
 * 2. A line through one point is refused.
 */
export function test_engine_motion_frame_turn(): void {
  // World targets are read without an entity reader.
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "actor",
    reader: (): IAutoMovieMotionEntityReader => {
      throw new Error("no entity is read");
    },
  } as unknown as IAutoMovieMotionEntityReader.IScope;
  function at(x: number, y: number, z: number): IAutoMovieMotionFrameTarget.IEntity {
    return {
      type: "world",
      transform: {
        position: { x, y, z },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
  }

  // 1.
  const turned: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    { type: "turn", of: at(1, 0, 0), from: at(0, 0, 0), to: at(0, 1, 0), degrees: 90 },
    0,
  );
  const expected: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90);
  TestValidator.predicate(
    "the frame turns about the line",
    Math.abs(turned.position.x) <= 1e-12 &&
      Math.abs(turned.position.y) <= 1e-12 &&
      Math.abs(turned.position.z + 1) <= 1e-12 &&
      AutoMovieEngineQuaternion.angleAfterNormalize(turned.rotation, expected) <= 1e-12,
  );

  // 2.
  TestValidator.error("a line through one point is refused", () =>
    AutoMovieEngineMotionFrame.transform(
      scope,
      { type: "turn", of: at(1, 0, 0), from: at(0, 0, 0), to: at(0, 0, 0), degrees: 90 },
      0,
    ),
  );
}
