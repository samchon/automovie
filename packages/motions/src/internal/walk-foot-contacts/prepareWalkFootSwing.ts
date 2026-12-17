import {
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import type { IHumanFootHeadingPitch } from "../foot-support/IHumanFootHeadingPitch";
import { STAND_TOE_OUT } from "../foot-support/STAND_TOE_OUT";
import { humanFootHeadingPitch } from "../foot-support/humanFootHeadingPitch";
import { humanFootRoll } from "../foot-support/humanFootRoll";
import type { IWalkFootEnd } from "./IWalkFootEnd";
import type { IWalkFootSwing } from "./IWalkFootSwing";
import { type IWalkFootTakeoffDeparture } from "./IWalkFootTakeoffDeparture";
import { WALK_FOOT_CLEARANCE } from "./WALK_FOOT_CLEARANCE";
import { WALK_FOOT_LEVEL } from "./WALK_FOOT_LEVEL";
import { WALK_FOOT_STIFF } from "./WALK_FOOT_STIFF";
import { prepareLevelClearance } from "./prepare-walk-foot-swing/prepareLevelClearance";
import { prepareWalkFootTakeoff } from "./prepareWalkFootTakeoff";

/**
 * Prepare a swing whose body, endpoint stances and initial rates are fixed.
 * The returned reader accepts its ratio in any order and owns no sample
 * cache.
 * Parameter body: The body whose hip height scales the authored lift.
 * Parameter side: The swinging foot.
 * Parameter props: The swing's fixed inputs.
 * Returns: The swinging foot at each ratio of the swing.
 */
export function prepareWalkFootSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  props: IWalkFootSwing,
): (ratio: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const stiff: boolean = props.stiff === true;

  // The raised-cosine lift reaches the bearing height at this share.
  // A running foot still leaves a stationary toe even when it will
  // land moving. Only the landing depends on the next stance.
  const height: number =
    (stiff ? WALK_FOOT_STIFF : 1) * props.lift * body.measure.hipHeight;
  // A runner folds the knee high past the supporting thigh. Open the
  // knee's plane by one standing toe-out through flight, returning to the
  // authored footprint at contact. The knee follows the foot heading.
  const opening: number = props.flight === true && !stiff
    ? side === "left"
      ? STAND_TOE_OUT
      : -STAND_TOE_OUT
    : 0;
  const release: number =
    height <= HUMAN_FOOT_BEARING
      ? 0
      : Math.asin(
          Math.sqrt(HUMAN_FOOT_BEARING / height),
        ) / Math.PI;
  const fromAngles: IHumanFootHeadingPitch =
    humanFootHeadingPitch(props.from.rotation);
  const toAngles: IHumanFootHeadingPitch =
    humanFootHeadingPitch(props.to.rotation);
  const leaving: number = fromAngles.heading;
  const headingDelta: number = AutoMovieCoreMath.wrapDegrees(
    toAngles.heading - leaving,
  );
  const left: number = fromAngles.pitch;
  const pitchDelta: number = toAngles.pitch - left;
  const rolled: number = humanFootRoll(props.from.rotation);
  const rollDelta: number = humanFootRoll(props.to.rotation) - rolled;
  const lowAt: NonNullable<IWalkFootSwing["clearanceAt"]> =
    props.clearanceAt ?? prepareLevelClearance(body, side);
  const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    props.to.ankle,
    props.from.ankle,
  );
  // A heel-first walking touchdown accepts a finite normal impact velocity
  // (Baines, Schwab and van Soest 2018, doi:10.1371/journal.pone.0197428). From the swing apex the
  // lowest-degree descent matching its height and zero rate is quadratic.
  // Its inverse gives the terminal share below the contact height.
  const heelImpact: boolean =
    props.settles === true &&
    props.impact !== false &&
    toAngles.pitch > 0 &&
    !stiff;
  const landing: number =
    props.settles === false ? 0 : heelImpact && release > 0
      ? (1 -
          Math.sqrt(1 - HUMAN_FOOT_BEARING / height)) /
        2
      : release;
  const { end }: IWalkFootSwing = props;
  const carriedTime: number = (1 - landing) * end;
  const turnTime: number = (stiff ? WALK_FOOT_LEVEL : 0.5) * end;
  const levelTime: number = WALK_FOOT_LEVEL * end;
  const lowest: ReturnType<typeof prepareWalkFootTakeoff> | undefined =
    release > 0 ? prepareWalkFootTakeoff(body, side) : undefined;
  const departure: IWalkFootTakeoffDeparture | undefined =
    props.airborne === true ? undefined : lowest?.(props.from);
  const arrival: IWalkFootTakeoffDeparture | undefined =
    props.settles === false ? lowest?.(props.to) : undefined;
  const landingSole: ReturnType<typeof prepareHumanFootPoint> | undefined =
    arrival === undefined
      ? undefined
      : prepareHumanFootPoint(body, side, arrival.socket);
  const sole: ReturnType<typeof prepareHumanFootPoint> | undefined =
    departure === undefined
      ? undefined
      : prepareHumanFootPoint(body, side, departure.socket);
  const { ankle: a, toes: fromToes }: IWalkFootEnd = props.from;
  const { toes: toToes }: IWalkFootEnd = props.to;
  const velocity: IAutoMovieVector3 = props.velocity;
  const bowX: number = props.bow?.x ?? 0;
  const bowZ: number = props.bow?.z ?? 0;
  let toesRate: number = props.rates?.toes ?? 0;
  let pitchRate: number = props.rates?.pitch ?? 0;
  // When a foot leaves on its toe tip while the ball is still within bearing
  // height of the floor, carrying a large forefoot-rocker pitch rate forward
  // about the pinned toe tip swings the ball horizontally before it clears the
  // floor. Bound the carried takeoff angular rates so the ball stays below the
  // floor-skate speed limit while still in the bearing band.
  if (
    departure !== undefined &&
    departure.socket === "toe" &&
    sole !== undefined &&
    (pitchRate !== 0 || toesRate !== 0)
  ) {
    const ballAt: ReturnType<typeof prepareHumanFootPoint> =
      prepareHumanFootPoint(body, side, "ball");
    const ballStart: IAutoMovieVector3 = ballAt(fromToes)(props.from);
    if (ballStart.y <= departure.point.y + HUMAN_FOOT_BEARING) {
      const dt: number = 1e-3;
      const nextToes: number = fromToes + toesRate * dt;
      const nextPlacement: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: a,
        rotation: HumanFootRotation(leaving, left + pitchRate * dt, rolled),
      };
      const toeNext: IAutoMovieVector3 = sole(nextToes)(nextPlacement);
      const pinnedNext: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: {
          x: a.x + (departure.point.x - toeNext.x),
          y: a.y,
          z: a.z + (departure.point.z - toeNext.z),
        },
        rotation: nextPlacement.rotation,
      };
      const ballNext: IAutoMovieVector3 = ballAt(nextToes)(pinnedNext);
      const ballSpeed: number =
        Math.hypot(ballNext.x - ballStart.x, ballNext.z - ballStart.z) / dt;
      const maxBallSpeed: number = 0.035;
      if (ballSpeed > maxBallSpeed) {
        const scale: number = maxBallSpeed / ballSpeed;
        pitchRate *= scale;
        toesRate *= scale;
      }
    }
  }
  const least: number = props.clearance ?? WALK_FOOT_CLEARANCE;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const carriedRate: (t: number) => number =
    AutoMovieCoreMotionSampling.prepareCarriedRate(carriedTime);
  const levelRate: (t: number) => number =
    AutoMovieCoreMotionSampling.prepareCarriedRate(levelTime);
  const turnRate: (t: number) => number =
    AutoMovieCoreMotionSampling.prepareCarriedRate(turnTime);
  return (ratio: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    const u: number = Math.min(1, Math.max(0, ratio));
    const travel: number = Math.min(1, u / (1 - landing));
    const s: number = share(travel);
    const carried: number = carriedRate(travel * carriedTime);
    const bump: number =
      heelImpact && u > 0.5 ? 1 - (2 * u - 1) ** 2 : Math.sin(Math.PI * u) ** 2;

    // A leg kept straight cannot carry its heel's rise through the swing: its foot is down at its landing height and pitch by `LEVEL` of the swing, and is lifted by `STIFF` of the gait's lift.
    const level: number = stiff ? share(Math.min(1, u / WALK_FOOT_LEVEL)) : s;
    const rising: number = stiff ? levelRate(u * end) : carried;
    const bowed: number = Math.sin(Math.PI * s) ** 2;
    const ankle: IAutoMovieVector3 = {
      x:
        a.x +
        delta.x * s +
        velocity.x * carried +
        bowX * bowed,
      y: a.y + delta.y * level + velocity.y * rising + height * bump,
      z:
        a.z +
        delta.z * s +
        velocity.z * carried +
        bowZ * bowed,
    };
    const heading: number = leaving + headingDelta * s + opening * bump;
    const turning: number = turnRate(u * end);
    const toes: number =
      fromToes * (1 - share(Math.min(1, 2 * u))) +
      toToes * share(Math.max(0, 2 * u - 1)) +
      toesRate * turning;

    // A foot that leaves or lands on its edge rolls between the two as its
    // pitch does.
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle,
      rotation: HumanFootRotation(
        heading,
        left + pitchDelta * level + pitchRate * turning,
        rolled + rollDelta * level,
      ),
    };
    const low: number = lowAt(placement, toes);

    // The sole rises at least with the lift until the least clearance
    // takes over, then keeps that clearance through mid-swing: the toe,
    // which the pitch and the relaxing toes turn down after toe-off, stays
    // over the floor's contact height from the share the travel is
    // released at (`release`, where the lift reaches that height), so no
    // sole is on the floor while it travels.
    const clearance: number = Math.max(
      least * bump,
      Math.min(height * bump, least),
    );
    if (low < clearance) ankle.y += clearance - low;
    if (
      departure !== undefined &&
      sole !== undefined &&
      u < release + release
    ) {
      const point: IAutoMovieVector3 = sole(toes)(placement);
      const released: number = share(Math.max(0, (u - release) / release));
      ankle.x += (departure.point.x - point.x) * (1 - released);
      ankle.z += (departure.point.z - point.z) * (1 - released);
    }
    // A running ankle continues moving as the forefoot lands. Match
    // the sole's horizontal position before it reaches bearing height.
    if (
      arrival !== undefined &&
      landingSole !== undefined &&
      1 - u < release + release
    ) {
      const point: IAutoMovieVector3 = landingSole(toes)(placement);
      const remaining: number = share(Math.max(0, (1 - u - release) / release));
      ankle.x += (arrival.point.x - point.x) * (1 - remaining);
      ankle.z += (arrival.point.z - point.z) * (1 - remaining);
    }
    return { placement, toes };
  };
}
