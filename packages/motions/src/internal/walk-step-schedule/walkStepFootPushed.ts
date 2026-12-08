import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STAND_TOE_OUT } from "../foot-support/STAND_TOE_OUT";
import { WALK_REACH_TWIST } from "../locomotion/WALK_REACH_TWIST";
import { WALK_FOOT_STIFF_PUSH } from "../walk-foot-contacts/WALK_FOOT_STIFF_PUSH";
import type { IWalkStepFootReach } from "./IWalkStepFootReach";
import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { WALK_STEP_FOOT_TURNED_SHARE } from "./WALK_STEP_FOOT_TURNED_SHARE";
import type { IFootprints } from "./walk-step-foot-pushed/IFootprints";
import type { ILeaving } from "./walk-step-foot-pushed/ILeaving";
import { prepareFootprints } from "./walk-step-foot-pushed/prepareFootprints";
import { preparePitch } from "./walk-step-foot-pushed/preparePitch";

/**
 * Set each footfall's push-off: a foot turned from the pelvis at its toe-off
 * pushes off less, since a turning step pivots more and pushes less in the
 * sagittal plane (Hase and Stein 1999): the pitch falls to `TURNED_SHARE` of
 * the straight one (Ficanha et al. 2013) as the turn reaches
 * `walkReach.TWIST`, linearly between (the interpolation is provisional, no
 * intermediate turn having been read), and a leg kept straight leaves the
 * floor nearly flat, a steep push-off needing the knee it does not bend.
 *
 * With a `reach`, a foot closer behind the other than the gait's full step
 * pushes off less: the heel rises only as far as the trailing leg must
 * lengthen to reach its foot behind the hip. In double support the hip lies
 * midway between the feet, so a gap g between the footprint the foot leaves
 * and the other foot's footprint at its toe-off puts its foot g/2 behind,
 * which a leg of length l reaches by lengthening `sqrt(l^2 + (g/2)^2) - l`,
 * about the square of the gap. In full stride the gap is one full step. The
 * sine of the pitch, the heel's rise about the toes' joint, scales by that
 * lengthening's share of the full step's: a shuffle of a few centimetres,
 * or a first step leaving from beside the other foot, leaves the floor
 * nearly flat, a full step at the full pitch, and a gap at or beyond the
 * full step keeps the full pitch.
 *
 * @param steps The footfalls, in order.
 * @param start Each foot flat where the walk begins.
 * @param yaw The pelvis's heading at a second, degrees.
 * @param push The straight full step's push-off pitch, degrees toes-down.
 * @param stiff The leg kept straight, if any.
 * @param reach The leg and the full step a shorter gap is scaled
 * against; every step pushes at the full pitch when absent.
 * @returns The footfalls with their push-offs.
 */
export function walkStepFootPushed(
  steps: readonly IWalkStepFootStep[],
  start: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  yaw: (t: number) => number,
  push: number,
  stiff?: AutoMovieHumanSide,
  reach?: IWalkStepFootReach,
): IWalkStepFootStep[] {
  const pitchOf: (gap: number) => number = preparePitch(push, reach);
  const left: IFootprints = prepareFootprints(steps, start.left, "left");
  const right: IFootprints = prepareFootprints(steps, start.right, "right");
  return steps.map((step: IWalkStepFootStep): IWalkStepFootStep => {
    const own: boolean = step.side === "left";
    const { leaving, from }: ILeaving = (own ? left : right).before(step);
    const turned: number = AutoMovieEngineMath.wrapDegrees(
      leaving -
        (yaw(step.toeOff) + (own ? STAND_TOE_OUT : -STAND_TOE_OUT)),
    );
    // The gap along the floor from the footprint the foot leaves to the
    // other foot's footprint at its toe-off.
    const ahead: IAutoMovieVector3 = (own ? right : left).stood(step.toeOff);
    const gap: number = Math.hypot(ahead.x - from.x, ahead.z - from.z);
    const pushed: number =
      -pitchOf(gap) *
      (1 -
        (1 - WALK_STEP_FOOT_TURNED_SHARE) *
          Math.min(1, Math.abs(turned) / WALK_REACH_TWIST));
    return {
      ...step,
      push:
        stiff === step.side ? Math.max(pushed, -WALK_FOOT_STIFF_PUSH) : pushed,
    };
  });
}
