import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePrepareChainConstants,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import { prepareMeasureHumanLimbAim } from "../action-preparation/prepareMeasureHumanLimbAim";
import { prepareRangeHumanElbow } from "../action-preparation/prepareRangeHumanElbow";
import { prepareRangeHumanShoulder } from "../action-preparation/prepareRangeHumanShoulder";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanLimbTravel } from "./IHumanLimbTravel";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanCurve } from "./prepareTravelHumanCurve";
import { prepareTravelHumanInput } from "./prepareTravelHumanInput";

/**
 * How far a limb's bones can move over a span while the evaluator closes the
 * limb on its track, from its root's travel: the hand's is its goal's, and the
 * two bones' follow from the ranges of the triangle's angles, of the line's
 * direction, of the swivel and of the twist.
 *
 * The aim is the shortest arc from the bent chain's line onto the target's, so
 * it turns no faster than the lines do over the cosine of half its angle. No
 * source derives this bound for a closed limb; the repository's own argument
 * for it is that shortest arc's angular velocity, `(n x n') + tan(a / 2) |n'|`
 * along the line. The joint ranges the closing clamps to are not part of the
 * bound: a reader takes each instant as the evaluator shows it.
 *
 * The line from the limb's root to its goal turns at most at the goal's speed
 * over the least length, as the cable of "Continuous Collision Detection for a
 * Robotic Arm Mounted on a Cable-Driven Parallel Robot" (2019, arXiv
 * 1909.10857, section III). A goal held on a bone moves with that bone, whose
 * motion adds to its own (Zhang, Redon, Lee and Kim 2007, section 6).
 *
 * A limb under a weight, one that follows its input by a share and one whose
 * line may turn by half a turn or come nearer its root than the limb folds are
 * not bounded. Halve a span that is too long for the last two.
 *
 * @param carrier The travel of the bone the track is held on.
 */
export function prepareTravelHumanLimb(
  body: IAutoMovieMotionHumanBody,
  speeds: readonly IHumanInputSpeed[],
  track: IAutoMovieMotionHumanPreparedLimb,
  carrier?: (span: IHumanTravelSpan) => IHumanTravel,
): (span: IHumanTravelSpan, root: IHumanTravel) => IHumanLimbTravel {
  const unbounded: IHumanTravel = { place: Infinity, turn: Infinity };
  const open: IHumanLimbTravel = {
    upper: unbounded,
    lower: unbounded,
    end: unbounded,
  };
  if (
    track.weight !== undefined ||
    track.mask !== undefined ||
    (track.on !== undefined && carrier === undefined) ||
    track.inputFollow !== undefined
  )
    return (): IHumanLimbTravel => open;
  const chain: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[track.limb]!;
  const carried: (start: number, end: number) => IHumanTravel =
    prepareTravelHumanInput(speeds, track.input);
  const point: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.position,
  );
  const position: (start: number, end: number) => number =
    prepareTravelHumanCurve(track.position);
  const rotation: (start: number, end: number) => number =
    prepareTravelHumanCurve(track.rotation);
  const swivel: (start: number, end: number) => number =
    prepareTravelHumanCurve(track.swivel);
  const twist: (start: number, end: number) => number = prepareTravelHumanCurve(
    track.twist,
  );
  const pivot: number =
    track.pivot === undefined ? 0 : AutoMovieCoreVector3.length(track.pivot);
  const wrist: ((start: number, end: number) => number) | undefined =
    track.wrist === undefined
      ? undefined
      : prepareTravelHumanCurve(track.wrist);
  const placeUpper: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = preparePlacePreparedBone(
    body,
    chain.chain.upper,
  );
  const placeEnd: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = preparePlacePreparedBone(
    body,
    chain.chain.effector,
  );
  const aim: (posture: IAutoMovieMotionHumanPosture) => number =
    prepareMeasureHumanLimbAim(body, track.limb);
  const first: number = AutoMovieCoreVector3.length(chain.lowerOffset);
  const second: number = AutoMovieCoreVector3.length(chain.effectorOffset);
  const shortest: number = Math.abs(first - second);
  const longest: number = first + second;
  const shoulder: (near: number, far: number) => number =
    prepareRangeHumanShoulder(first, second);
  const elbow: (near: number, far: number) => number = prepareRangeHumanElbow(
    first,
    second,
  );
  return (span: IHumanTravelSpan, root: IHumanTravel): IHumanLimbTravel => {
    const { posture, start, end: last }: IHumanTravelSpan = span;
    const input: IHumanTravel = carrier?.(span) ?? carried(start, last);
    const held: number = AutoMovieCoreVector3.length(point(start));
    const path: number = position(start, last);
    const attitude: number = rotation(start, last);
    const end: IHumanTravel = {
      place:
        path +
        pivot * attitude +
        input.place +
        (input.turn === 0 ? 0 : input.turn * (held + path + pivot)),
      turn: attitude + input.turn,
    };
    const length: number = AutoMovieCoreVector3.distance(
      placeUpper(posture).position,
      placeEnd(posture).position,
    );
    const moved: number = root.place + end.place;
    if (moved >= length || length - moved < shortest) return open;
    const near: number = length - moved;
    const far: number = Math.min(length + moved, longest);
    const bent: number = shoulder(near, far);
    const line: number = Math.asin(moved / length) + root.turn + bent;
    const aimed: number = aim(posture) + line;
    if (aimed >= Math.PI) return open;
    const upper: number =
      root.turn + line / Math.cos(aimed / 2) + swivel(start, last) + 2 * bent;
    const lower: number = upper + elbow(near, far) + twist(start, last);
    const middle: number = root.place + first * upper;
    return {
      upper: { place: root.place, turn: upper },
      lower: { place: middle, turn: lower },
      end: {
        // Beyond its reach the end leaves its goal and hangs from the chain.
        place: length + moved < longest ? end.place : middle + second * lower,
        // A wrist given by its own angles hangs from the lower bone.
        turn:
          wrist === undefined
            ? end.turn
            : lower + (Math.sqrt(3) * Math.PI * wrist(start, last)) / 180,
      },
    };
  };
}
