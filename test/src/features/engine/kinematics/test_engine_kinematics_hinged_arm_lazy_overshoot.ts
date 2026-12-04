import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A score whose overshoot is read lazily under a certified lower bound
 * (`floor`) and a cheaper legality test (`positive`) chooses what the same
 * score read at once chooses, and reads fewer overshoots
 * (`hingedSwivelAhead`).
 *
 * Scenarios, two one-metre segments, a grid of reachable targets, an
 * obstruction that refuses the mid joint inside a slab, the score preferring
 * the mid joint toward +X, cold and with a placed pole:
 *
 * 1. Every request answers the same swivel, branch and overshoot whether the
 *    overshoot is read at once or under its floor.
 * 2. The lazy reading reads fewer overshoots over the grid.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the slab obstruction, the floor and the compared answers.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public articulation entry with an eager and a lazy score and compares the answers.
 * @evidence contracts/development/testing.md#independent-expectations A floor at or above an admitted incumbent's overshoot can only lose unless the deviation wins, so the two orders choose alike.
 */
export function test_engine_kinematics_hinged_arm_lazy_overshoot(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  let eagerReads: number = 0;
  let lazyReads: number = 0;
  let same: boolean = true;
  for (const target of TARGETS)
    for (const placed of [false, true]) {
      const chain: IAutoMovieHingedChainGeometry = {
        upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
        midOffset: { x: 0, y: -1, z: 0 },
        midRest: identity,
        endOffset: { x: 0, y: -1, z: 0 },
        hinge: { x: 1, y: 0, z: 0 },
        target,
      };
      function mid(upper: IAutoMovieQuaternion): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(upper, chain.midOffset);
    }
      // Degrees inside the slab 0.2 < x < 0.6: an obstruction read lazily.
      function blocked(upper: IAutoMovieQuaternion): number {
      const x: number = mid(upper).x;
      return x > 0.2 && x < 0.6 ? 100 * Math.min(x - 0.2, 0.6 - x) : 0;
    }
      const prepared = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper).target(
        target,
      );
      const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({
        placed,
      });
      const pole = placed ? { pole: (): number => 40 } : {};
      const eager = solve({
        prepared,
        ...pole,
        score: (upper: IAutoMovieQuaternion) => {
          ++eagerReads;
          return { overshoot: blocked(upper), deviation: -mid(upper).x };
        },
      });
      const lazy = solve({
        prepared,
        ...pole,
        score: (upper: IAutoMovieQuaternion) => {
          let read: number | undefined;
          return {
            get overshoot(): number {
              if (read === undefined) {
                ++lazyReads;
                read = blocked(upper);
              }
              return read;
            },
            floor: 0,
            positive: (): boolean => mid(upper).x > 0.2 && mid(upper).x < 0.6,
            deviation: -mid(upper).x,
          };
        },
      });
      same &&=
        eager !== null &&
        lazy !== null &&
        eager.swivel === lazy.swivel &&
        eager.branch === lazy.branch &&
        eager.overshoot === lazy.overshoot;
    }
  TestValidator.predicate("the lazy overshoot chooses alike", same);
  TestValidator.predicate(
    "the lazy overshoot reads fewer overshoots",
    lazyReads < eagerReads,
  );
}

/** Reachable targets, world metres. */
const TARGETS: readonly IAutoMovieVector3[] = [
  { x: 0, y: -1.5, z: -0.5 },
  { x: 0.3, y: -1.2, z: -0.6 },
  { x: -0.4, y: -1.0, z: -0.8 },
  { x: 0.5, y: -0.6, z: -1.2 },
  { x: 0, y: -0.4, z: -1.4 },
];
