import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { checkSupportTransferDock } from "../../../../../packages/motions/src/authoring/internal/checkSupportTransferDock";

/** A support rectangle and its prop's motion (`checkSupportTransferDock`). */
type Endpoint = Parameters<typeof checkSupportTransferDock>[0];

/**
 * Check docking geometry through a one-second support transfer.
 *
 * Scenarios:
 *
 * 1. With two level half-metre rectangles, admit still supports in both docking
 *    modes. Admit equal one-metre-per-second translation in co-moving mode and
 *    refuse it on `from` in stationary mode.
 * 2. Refuse the destination on `to` when it drifts 6 mm per second, beyond a
 *    planted foot's 5 mm slip by the trailing touchdown, or is tilted five
 *    degrees, which lifts its corners beyond a rigid contact's 2 mm.
 * 3. Supports certified at rest give the same verdict and refused second as
 *    sampled ones, reading no frame when both rest.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish still and co-moving endpoints and identify the axes of motion and tilt refusals.
 * @evidence contracts/development/testing.md#behavioral-verification The fixture exercises stationary and co-moving docking with explicit endpoint axes for movement and tilt.
 * @evidence contracts/development/testing.md#independent-expectations The frame callbacks prescribe zero, equal or different translations, making the relative drift and tilt independent of the docking reader.
 */
export function test_motions_carrier_check_support_transfer_dock(): void {
  const up: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const tiltAboutX: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  let reads: number = 0;
  function endpoint(
    axis: "from" | "to",
    at: IAutoMovieVector3,
    move: (seconds: number) => IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = up,
    rests: boolean = false,
  ): Endpoint {
    return {
      axis,
      frame: (seconds: number): IAutoMovieRigidTransform => {
        ++reads;
        const by: IAutoMovieVector3 = move(seconds);
        return {
          position: { x: at.x + by.x, y: at.y + by.y, z: at.z + by.z },
          rotation,
        };
      },
      propFrame: { position: at, rotation },
      rests,
      origin: at,
      rotation,
      x: 0.25,
      z: 0.25,
    };
  }
  function still(): IAutoMovieVector3 {
    return {
      x: 0,
      y: 0,
      z: 0,
    };
  }
  const sliding: (rate: number) => (seconds: number) => IAutoMovieVector3 =
    (rate: number): ((seconds: number) => IAutoMovieVector3) =>
    (seconds: number): IAutoMovieVector3 => ({ x: rate * seconds, y: 0, z: 0 });
  const platform: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const deck: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  function refused(from: Endpoint, to: Endpoint, coMoving: boolean): string {
    try {
      checkSupportTransferDock(from, to, 0, 1, coMoving);
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    }
    return "admitted";
  }
  TestValidator.equals(
    "the docks",
    [
      refused(
        endpoint("from", platform, still),
        endpoint("to", deck, still),
        false,
      ),
      refused(
        endpoint("from", platform, still),
        endpoint("to", deck, still),
        true,
      ),
      refused(
        endpoint("from", platform, sliding(1)),
        endpoint("to", deck, sliding(1)),
        true,
      ),
      refused(
        endpoint("from", platform, sliding(1)),
        endpoint("to", deck, sliding(1)),
        false,
      ),
      refused(
        endpoint("from", platform, sliding(1)),
        endpoint("to", deck, sliding(1.006)),
        true,
      ),
      refused(
        endpoint("from", platform, still),
        endpoint(
          "to",
          deck,
          still,
          tiltAboutX(5),
        ),
        false,
      ),
    ],
    ["admitted", "admitted", "admitted", "from", "to", "to"],
  );

  // 3. Certified rest.
  function verdict(from: Endpoint, to: Endpoint, coMoving: boolean): unknown[] {
    reads = 0;
    try {
      checkSupportTransferDock(from, to, 0, 1, coMoving);
      return ["admitted", reads];
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      return [error.axis, error.value, reads];
    }
  }
  const tilt: IAutoMovieQuaternion = tiltAboutX(5);
  for (const coMoving of [false, true]) {
    TestValidator.equals(
      "resting supports are read once",
      verdict(
        endpoint("from", platform, still, up, true),
        endpoint("to", deck, still, up, true),
        coMoving,
      ),
      ["admitted", 0],
    );
    TestValidator.predicate(
      "a resting tilted deck refuses at the sampled second",
      same(
        verdict(
          endpoint("from", platform, still, up, true),
          endpoint("to", deck, still, tilt, true),
          coMoving,
        ),
        verdict(
          endpoint("from", platform, still),
          endpoint("to", deck, still, tilt),
          coMoving,
        ),
      ),
    );
  }
  TestValidator.predicate(
    "a resting platform beside a drifting deck",
    same(
      verdict(
        endpoint("from", platform, still, up, true),
        endpoint("to", deck, sliding(0.006)),
        false,
      ),
      verdict(
        endpoint("from", platform, still),
        endpoint("to", deck, sliding(0.006)),
        false,
      ),
    ),
  );
}

/* The same refusal axis and second, compared exactly. */
function same(a: readonly unknown[], b: readonly unknown[]): boolean {
  return Object.is(a[0], b[0]) && Object.is(a[1], b[1]);
}
