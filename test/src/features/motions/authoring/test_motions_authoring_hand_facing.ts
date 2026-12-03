import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { captureRefusal } from "../../internal/captureRefusal";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanHand.facing` turns the hand's rest fingers and palm
 * onto the named directions, mirrored between the hands by `out`.
 *
 * Scenarios:
 *
 * 1. Fingers `forward`, palm `down`: each hand's rest fingers (left +X, right
 *    −X) turn onto +Z and its rest palm (−Y) stays −Y.
 * 2. Fingers `out`, palm `forward`: the right hand's fingers stay −X and its
 *    palm turns onto +Z; the left hand's fingers stay +X, its palm onto +Z.
 * 3. A palm named roughly across the fingers (a share of the way from
 *    `forward` to `down` against fingers `forward`) gives the rotation of the
 *    palm squared against the fingers.
 * 4. Fingers `up` with palm `down` refuses on `facing`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each facing, the mirror by `out`, the squaring of the palm and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner and turns the documented rest directions by its rotation.
 * @evidence contracts/development/testing.md#independent-expectations The rest fingers point ±X and the palms −Y; a rotation onto named axes maps them onto those unit axes exactly, and `out` is −X for the right hand and +X for the left.
 */
export function test_motions_authoring_hand_facing(): void {
  for (const side of ["left", "right"] as const) {
    const fingers: IAutoMovieVector3 = {
      x: side === "left" ? 1 : -1,
      y: 0,
      z: 0,
    };
    const palm: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    const down: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side,
      facing: { fingers: "forward", palm: "down" },
    });
    TestValidator.predicate(
      `${side}: fingers forward, palm down`,
      vclose(turn(down, fingers), { x: 0, y: 0, z: 1 }, EPSILON) &&
        vclose(turn(down, palm), { x: 0, y: -1, z: 0 }, EPSILON),
    );
    const out: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side,
      facing: { fingers: "out", palm: "forward" },
    });
    TestValidator.predicate(
      `${side}: fingers out, palm forward`,
      vclose(turn(out, fingers), fingers, EPSILON) &&
        vclose(turn(out, palm), { x: 0, y: 0, z: 1 }, EPSILON),
    );
    const rough: IAutoMovieMotionHumanHand.IFacing = {
      fingers: "forward",
      palm: { type: "between", between: ["forward", "down"], share: 0.75 },
    };
    TestValidator.predicate(
      `${side}: a palm named roughly across the fingers is squared against them`,
      vclose(
        turn(AutoMovieMotionHumanHand.facing({ side, facing: rough }), palm),
        { x: 0, y: -1, z: 0 },
        EPSILON,
      ),
    );
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      (): unknown =>
        AutoMovieMotionHumanHand.facing({
          side,
          facing: { fingers: "up", palm: "down" },
        }),
    );
    TestValidator.equals(
      `${side}: fingers and palm along one line refuse on the facing`,
      refused === null ? null : [refused.kind, refused.axis],
      ["parameter", "facing"],
    );
  }
}

function turn(
  rotation: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, v);
}

/* Rounding of a unit rotation, unitless. */
const EPSILON: number = 1e-9;
