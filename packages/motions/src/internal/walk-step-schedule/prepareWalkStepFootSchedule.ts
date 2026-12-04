import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import type { IWalkStepFootAirborne } from "./IWalkStepFootAirborne";
import type { IWalkStepFootInherited } from "./IWalkStepFootInherited";
import type { IWalkStepFootScheduled } from "./IWalkStepFootScheduled";
import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { WALK_STEP_FOOT_PUSH } from "../../compose/locomotion/WALK_STEP_FOOT_PUSH";
import { prepareWalkFootStance } from "../walk-foot-contacts/prepareWalkFootStance";

/**
 * Prepares one foot's stance and swing from timed world-space footprints.
 *
 * @param body The body.
 * @param side The foot.
 * @param start The foot flat where the walk begins.
 * @param own The foot's footfalls, in order.
 * @param typical The gait's cruising stance, seconds, which an opening or
 * closing stance's rockers take their shares of
 * (`walkFootStance`).
 * @param raised How far the gait holds the heels off the floor, degrees.
 * @param inPlace A stepping turn without a heel strike or forefoot push.
 * @param airborne A foot entered in the air, its first footfall's toe-off at
 * the start: its first swing leaves from where it is, with the velocity it
 * entered with, instead of from an opening stance. Absent for a foot
 * standing at the start.
 * @param landing The stance a raised gait's closing stance takes its
 * rockers' shares of (`walkFootStance`); `typical` when absent.
 * @returns The foot's scheduled stance at a second, with its swing while it
 * swings.
 */
export function prepareWalkStepFootSchedule(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  start: IAutoMovieMotionHumanFoot.IPlacement,
  own: readonly IWalkStepFootStep[],
  typical: number,
  raised: number,
  inPlace: boolean = false,
  airborne?: IWalkStepFootAirborne,
  landing: number = typical,
): (t: number) => IWalkStepFootScheduled {
  const stance: ReturnType<typeof prepareWalkFootStance> =
    prepareWalkFootStance(body, side);
  const footfalls: readonly (IWalkStepFootStep | undefined)[] = [
    ...own,
    undefined,
  ];
  const stances: readonly IScheduled["stance"][] = footfalls.map(
    (next: IWalkStepFootStep | undefined, i: number): IScheduled["stance"] => {
      const previous: IWalkStepFootStep | undefined = own[i - 1];
      const flat: IAutoMovieMotionHumanFoot.IPlacement =
        previous?.flat ?? start;
      const facing: number =
        previous?.heading ?? humanFootHeading(start.rotation);
      const strike: number = previous?.heelStrike ?? -Infinity;

      // The opening stance follows its first step's direction; later ones
      // retain the direction of the footprint they stand on.
      const backward: boolean = (previous ?? next)?.backward === true;
      const staged =
        inPlace || previous?.inPlace === true
          ? (): IAutoMovieMotionHumanWalkFoot.IFoot => ({
              placement: {
                ankle: { ...flat.ankle },
                rotation: { ...flat.rotation },
              },
              toes: 0,
            })
          : stance(
              flat,
              facing,
              strike,
              next?.toeOff ?? Infinity,
              next?.push ?? -WALK_STEP_FOOT_PUSH,
              typical,
              raised,
              backward,
              landing,
            );
      return previous?.inherited === undefined
        ? staged
        : prepareInheritedStance(
            body,
            side,
            previous.inherited,
            strike,
            next?.toeOff ?? Infinity,
            typical,
            staged,
          );
    },
  );
  const scheduled: readonly IScheduled[] = footfalls.map(
    (step: IWalkStepFootStep | undefined, i: number): IScheduled => ({
      step,
      stance: stances[i]!,
      swing:
        step === undefined
          ? undefined
          : {
              from:
                i === 0 && airborne !== undefined
                  ? {
                      placement: {
                        ankle: { ...airborne.foot.placement.ankle },
                        rotation: { ...airborne.foot.placement.rotation },
                      },
                      toes: airborne.foot.toes,
                    }
                  : stances[i]!(step.toeOff),
              to: stances[i + 1]!(step.heelStrike),
            },
    }),
  );
  const next: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      own.length,
      (index: number): number => own[index]!.heelStrike,
    );
  return (t: number): IWalkStepFootScheduled => {
    const place: number = next(t);
    const { step, stance: stood, swing }: IScheduled = scheduled[place]!;
    if (step === undefined || swing === undefined) return stood(t);
    // Before the start a foot entered in the air was moving as it entered,
    // so its swing leaves with the entry's velocity.
    if (place === 0 && airborne !== undefined && t < step.toeOff)
      return {
        placement: {
          ankle: AutoMovieEngineVector3.add(
            airborne.foot.placement.ankle,
            AutoMovieEngineVector3.scale(airborne.velocity, t - step.toeOff),
          ),
          rotation: { ...airborne.foot.placement.rotation },
        },
        toes: airborne.foot.toes,
      };
    if (t < step.toeOff) return stood(t);
    const u: number = (t - step.toeOff) / (step.heelStrike - step.toeOff);
    const end: IAutoMovieMotionHumanWalkFoot.IFoot =
      u < 0.5 ? swing.from : swing.to;
    return {
      placement: {
        ankle: { ...end.placement.ankle },
        rotation: { ...end.placement.rotation },
      },
      toes: end.toes,
      swing: { place, u, off: step.toeOff, on: step.heelStrike },
    };
  };
}

/*
 * A footfall of a foot's schedule with the stance before it.
 */
interface IScheduled {
  /*
   * The footfall; none after the last.
   */
  step: IWalkStepFootStep | undefined;

  /*
   * The stance it leaves.
   */
  stance: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

  /*
   * Where its swing starts and ends; none after the last.
   */
  swing:
    | {
        from: IAutoMovieMotionHumanWalkFoot.IFoot;
        to: IAutoMovieMotionHumanWalkFoot.IFoot;
      }
    | undefined;
}

/*
 * Ease a previously scheduled landing into its new gait about the same sole
 * datum.
 */
function prepareInheritedStance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  foot: IWalkStepFootInherited,
  strike: number,
  leaving: number,
  typical: number,
  staged: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
): (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const settle: number = Math.min(typical, leaving - strike) / 3;
  const placed: IAutoMovieMotionHumanWalkFoot.IFoot = staged(strike + settle);
  const output: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    foot.socket,
  )();
  const input: IAutoMovieVector3 = foot.contact ?? output;
  const contact: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(input, output);
  const anchor: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      foot.anchor,
      AutoMovieEngineVector3.add(
        placed.placement.ankle,
        AutoMovieEngineQuaternion.rotateVector(
          placed.placement.rotation,
          output,
        ),
      ),
    );
  const turn: (
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
    AutoMovieEngineQuaternion.prepareSlerp(
      foot.placement.rotation,
      placed.placement.rotation,
    );
  const toes: number = placed.toes - foot.toes;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    if (t <= strike) return { placement: foot.placement, toes: foot.toes };
    if (t >= strike + settle) return staged(t);
    const ratio: number = share((t - strike) / settle);
    const rotation: IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
      turn(ratio);
    return {
      placement: {
        rotation,
        ankle: AutoMovieEngineVector3.subtract(
          anchor(ratio),
          AutoMovieEngineQuaternion.rotateVector(rotation, contact(ratio)),
        ),
      },
      toes: foot.toes + toes * ratio,
    };
  };
}
