import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePrepareChainConstants,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanLimbTravel } from "./IHumanLimbTravel";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareMeasureHumanLimbAim } from "../action-preparation/prepareMeasureHumanLimbAim";
import { prepareRangeHumanElbow } from "../action-preparation/prepareRangeHumanElbow";
import { prepareRangeHumanShoulder } from "../action-preparation/prepareRangeHumanShoulder";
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
 * bound: `prepareCertifyHumanLimb` reads each instant as the evaluator shows
 * it.
 *
 * A limb under a weight, one held on another bone and one whose line may reach
 * its root are not bounded.
 */
export function prepareTravelHumanLimb(
  body: IAutoMovieMotionHumanBody,
  speeds: readonly IHumanInputSpeed[],
  track: IAutoMovieMotionHumanPreparedLimb,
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
    track.on !== undefined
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
  const first: number = AutoMovieEngineVector3.length(chain.lowerOffset);
  const second: number = AutoMovieEngineVector3.length(chain.effectorOffset);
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
    const input: IHumanTravel = carried(start, last);
    const held: number = AutoMovieEngineVector3.length(point(start));
    const path: number = position(start, last);
    const end: IHumanTravel = {
      place:
        path +
        input.place +
        (input.turn === 0 ? 0 : input.turn * (held + path)),
      turn: rotation(start, last) + input.turn,
    };
    const length: number = AutoMovieEngineVector3.distance(
      placeUpper(posture).position,
      placeEnd(posture).position,
    );
    const moved: number = root.place + end.place;
    if (!(moved < length)) return open;
    const near: number = Math.max(length - moved, shortest);
    const far: number = Math.min(length + moved, longest);
    const bent: number = shoulder(near, far);
    const line: number = Math.asin(moved / length) + root.turn + bent;
    const aimed: number = aim(posture) + line;
    if (!(aimed < Math.PI)) return open;
    const upper: number =
      root.turn + line / Math.cos(aimed / 2) + swivel(start, last) + 2 * bent;
    return {
      upper: { place: root.place, turn: upper },
      lower: {
        place: root.place + first * upper,
        turn: upper + elbow(near, far) + twist(start, last),
      },
      end,
    };
  };
}
