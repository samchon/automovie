import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../../foot-support/humanFootPitch";
import { WALK_LIFT } from "../../locomotion/WALK_LIFT";
import { WALK_STEPS_WIDTH } from "../../locomotion/WALK_STEPS_WIDTH";
import { WALK_TICK } from "../../locomotion/WALK_TICK";
import { type IWalkFootEnd } from "../IWalkFootEnd";
import { prepareWalkFootSwing } from "../prepareWalkFootSwing";
import type { Passing } from "./Passing";
import type { ReadSwing } from "./ReadSwing";
import type { Swing } from "./Swing";
import { preparePassing } from "./preparePassing";

/**
 * Prepare a foot's swings from their endpoints.
 * Parameter body: The plan's fixed body.
 * Parameter gait: The gait's lift, straight leg and landing rule.
 * Parameter at: The stance endpoint reader, in action seconds.
 * Parameter closing: Whether a swing landing at a second lands in its foot's
 * closing stance.
 * Parameter stepped: Whether a swing landing at a second is a flight gait's step
 * in place.
 * Parameter side: The swinging foot.
 * Returns: The stage of a swing's toe-off and heel strike, which returns its
 * ratio reader.
 */
export function prepareSide(
  body: IAutoMovieMotionHumanBody,
  gait: Pick<
    IAutoMovieMotionHumanWalkGait,
    "lift" | "stiff" | "swing" | "toeClearance" | "width"
  >,
  at: (side: AutoMovieHumanSide, t: number) => IWalkFootEnd,
  closing: (side: AutoMovieHumanSide, on: number) => boolean,
  stepped: (side: AutoMovieHumanSide, on: number) => boolean,
  side: AutoMovieHumanSide,
): (swing: Swing) => ReadSwing {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const passing: Passing = preparePassing(
    side,
    (gait.width ?? WALK_STEPS_WIDTH) * body.measure.hipHeight,
  );
  const stiff: boolean = gait.stiff === side;
  const impact: boolean = gait.swing <= 1;
  const lower: number = Math.min(gait.lift, WALK_LIFT);
  // The swing departs from the stance's own end, its left limit at the
  // toe-off: the stance's last two readings, a tick and two ticks before,
  // give its rates by a backward difference and its end one tick on. Read
  // at the toe-off itself the foot is already the swing's, which the
  // stance's rule no longer holds (a sprint's settled foot there stood
  // 4.8 degrees and 12.6 mm off its stance a tick before), and the rates
  // read across that seam carried the swing's foot past upright and its
  // ankle away behind the running hip.
  return (swing: Swing): ReadSwing => {
    const before: IWalkFootEnd = at(side, swing.off - WALK_TICK);
    const earlier: IWalkFootEnd = at(side, swing.off - 2 * WALK_TICK);
    const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      before.ankle,
      earlier.ankle,
    );
    const from: IWalkFootEnd = {
      ankle: AutoMovieEngineVector3.add(before.ankle, moved),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            before.rotation,
            AutoMovieEngineQuaternion.inverse(earlier.rotation),
          ),
          before.rotation,
        ),
      ),
      toes: 2 * before.toes - earlier.toes,
    };
    const to: IWalkFootEnd = at(side, swing.on);
    // A flight gait's step in place is a walk's step (`walkStepsFootprints`).
    const walking: boolean = stepped(side, swing.on);
    const bow: IAutoMovieVector3 | undefined = passing(
      from.ankle,
      to.ankle,
      at(other, (swing.off + swing.on) / 2),
    );
    return prepareWalkFootSwing(body, side, {
      from,
      velocity: AutoMovieEngineVector3.scale(moved, 1 / WALK_TICK),
      rates: {
        pitch:
          (humanFootPitch(before.rotation) - humanFootPitch(earlier.rotation)) /
          WALK_TICK,
        toes: (before.toes - earlier.toes) / WALK_TICK,
      },
      to,
      ...(bow === undefined ? {} : { bow }),
      end: swing.on - swing.off,
      lift: walking ? lower : gait.lift,
      ...(gait.toeClearance === undefined
        ? {}
        : { clearance: gait.toeClearance }),
      stiff,
      // A walking foot sets down at rest; a running one strikes moving,
      // except into a closing stance, which lands flat to bear a body coming
      // to stand (`walkFootStance`), at rest from its high lift.
      settles: impact || walking || closing(side, swing.on),
      impact,
      flight: gait.swing > 1 && !walking,
    });
  };
}
