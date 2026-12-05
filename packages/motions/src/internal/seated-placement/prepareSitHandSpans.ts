import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { TrajectoryHumanLegsSeeded } from "../rider-placement/mount-transfers/TrajectoryHumanLegsSeeded";
import { trajectoryHumanLegs } from "../limb-swivel/trajectoryHumanLegs";
import { prepareSitHandMeet } from "../body-kinematics/prepareSitHandMeet";
import type { IProps as ISitHandSpansProps } from "./sit-hand-spans/IProps";
import type { ISpans as ISitHandSpansSpans } from "./sit-hand-spans/ISpans";
import type { IHand as ISitHandSpansHand } from "./sit-hand-spans/IHand";
import { prepareProgress } from "./sit-hand-spans/prepareProgress";

/**
 * Prepare a sit's legs, planned once over it (`trajectoryHumanLegs`: every reader of its
 * posture places them at this trajectory, `IAutoMovieHumanLimbGoal.seed`, so the
 * thighs the hands are laid on are the thighs shown), and when each hand leaves
 * its hanging rest and when it rests, and how far it is on the way at a second.
 * A hand with an armrest is brought onto it from `reaching` of the descent to
 * seat contact. A hand with none hangs while the thighs come up under it and is
 * laid on its thigh from contact to seated; a hanging hand its rising thigh
 * meets before the seat takes the body (`sitHandMeet`, the body's own geometry)
 * lands on the thigh as the thigh comes up instead: its rest opens at that
 * instant, reached over the law's own reach time (seated less contact). The
 * trajectory and the meeting instants are read once, here, at plan time.
 * Parameter props: The sit's timing, its lowering, its armrests and the entry.
 * Returns: The legs' stamp and each hand's span and progress.
 */
export function prepareSitHandSpans(
  props: ISitHandSpansProps,
): ISitHandSpansSpans {
  const { contact, descent, duration }: ISitHandSpansProps = props;
  const hands: readonly IBraced[] = SIDES.map(
    (side: AutoMovieHumanSide): IBraced => ({
      side,
      braced: props.armrest(side),
    }),
  );
  const legs: TrajectoryHumanLegsSeeded = trajectoryHumanLegs({
    body: props.body,
    posture: props.lowered,
    span: { start: 0, end: duration },
    instants: [contact, descent],
    entry: props.entry,
  });
  const meets: Partial<Record<AutoMovieHumanSide, number>> =
    prepareSitHandMeet({
      body: props.body,
      entry: props.entry,
      sides: hands
        .filter(({ braced }: IBraced): boolean => !braced)
        .map(({ side }: IBraced): AutoMovieHumanSide => side),
      end: contact,
    })(
      (t: number): IAutoMovieMotionHumanPosture => legs(props.lowered(t), t),
    );
  function prepareHand({ side, braced }: IBraced): ISitHandSpansHand {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = spanOf(
      braced,
      meets[side],
    );
    return { span, progress: prepareProgress(span) };
  }
  function spanOf(
    braced: boolean,
    meet: number | undefined,
  ): IAutoMovieMotionHumanArmPlanned.ISpan {
    if (braced)
      return {
        start: props.reaching * descent,
        ready: contact,
        relax: duration,
        end: duration,
      };
    return meet !== undefined && meet < contact
      ? {
          start: Math.max(0, meet - (descent - contact)),
          ready: meet,
          relax: duration,
          end: duration,
        }
      : { start: contact, ready: descent, relax: duration, end: duration };
  }
  const [left, right] = hands as [IBraced, IBraced];
  return { legs, left: prepareHand(left), right: prepareHand(right) };
}

/**
 * One hand and whether it has an armrest.
 */
interface IBraced {
  side: AutoMovieHumanSide;
  braced: boolean;
}

/**
 * The two hands, in the order their spans are read.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
