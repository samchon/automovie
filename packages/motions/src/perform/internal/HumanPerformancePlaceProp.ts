import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformancePropSnapshot } from "./HumanPerformancePropSnapshot";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceReadMissing } from "./HumanPerformanceReadMissing";
import { HumanPerformanceRest } from "./HumanPerformanceRest";
import { HumanPerformanceSite } from "./HumanPerformanceSite";
import type { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlight } from "./HumanPropFlight";
import { HumanSegmentShown } from "./HumanSegmentShown";
import { placeDemandedHumanPerformer } from "./placeDemandedHumanPerformer";

/*
 * The reader of a prop a placed action's context gives
 * (`IAutoMovieMotionHumanActionContext.prop`): the prop, its displayed frame at
 * a film second (over a carrier, a prop this performer carries is read on the
 * pose the action is laid on, never through its own posture), its posed
 * material, launch, flight approach, mount, holder and articulation state.
 * Parameter self: The resolving performance.
 * Parameter own: The placed action's performer.
 * Parameter over: Whether the action is laid over a carrier.
 * Parameter person: The performer's placed record.
 * Parameter laid: The overlays the action is laid on.
 * Parameter named: The parameter an id was named through, for a refusal.
 * Parameter catching: The flying prop the action declares it takes and its
 * hands (`IAutoMovieMotionHumanActionLaw.catches`); none when it takes none.
 * Returns: The reader by prop.
 * When no prop has the subject.
 */
export function HumanPerformancePlaceProp(
  self: IAutoMovieMotionHumanPerformanceState,
  own: string,
  over: boolean,
  person: IAutoMovieMotionHumanSegment.IPerson,
  laid: number,
  named: (id: string, otherwise: string) => string,
  catching?: IAutoMovieMotionHumanActionLaw.ICatch,
): (subject: string) => IAutoMovieMotionHumanPropReader {
  return (subject: string): IAutoMovieMotionHumanPropReader => {
    const found: IAutoMovieMotionHumanProp | undefined =
      self.props.get(subject);
    if (found === undefined)
      throw HumanPerformanceReadMissing(
        "prop",
        subject,
        [...self.props.keys()],
        named(subject, "prop"),
      );
    // Bound after narrowing: the hoisted `driven` below reads it.
    const prop: IAutoMovieMotionHumanProp = found;
    // Read a carried prop on the overlay's base pose for the prop frame and
    // every named contact on it.
    function frame(seconds: number): IAutoMovieRigidTransform {
      return HumanPerformanceRead.prop(
        self,
        subject,
        seconds,
        over
          ? {
              subject: own,
              bones: (
                requested?: ReadonlySet<AutoMovieHumanoidBone>,
              ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
                HumanSegmentShown.laid(
                  person,
                  laid,
                  (): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
                    HumanSegmentShown.bones(person, seconds, requested),
                ),
            }
          : undefined,
      );
    }
    function driven(
      seconds: number,
    ): IAutoMovieMotionHumanProp.IPosed | undefined {
      return HumanPerformanceObject.driven(self, prop, seconds);
    }
    function flightApproach(
      seconds: number,
      before: number,
    ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
      // A sweep reads placed colliders. While placing an interception, put
      // pending paths through its horizon on the same clock before the sweep.
      // The action being solved and a partner waiting on it keep their placed
      // poses under the schedule's existing cycle rule.
      if (self.demand !== undefined && !self.flying.has(subject))
        for (const [other, actor] of self.people)
          if (other !== own)
            placeDemandedHumanPerformer(
              self,
              actor,
              other,
              seconds,
              (): string => named(subject, "prop"),
              self.meeting?.(other) !== undefined,
            );

      // The interception places its own catching hands. Its approaching ball
      // leaves them out of the colliders from launch through interception.
      return HumanPropFlight.approach(
        self,
        subject,
        seconds,
        before,
        (catching?.prop === subject ? catching.hands : []).map(
          (side: AutoMovieHumanSide): HumanPropCatchHands.IApproach => ({
            subject: own,
            side,
            from: -Infinity,
            until: seconds,
          }),
        ),
      );
    }
    return {
      prop,
      frame,
      snapshot: (seconds: number): IAutoMovieMotionHumanPropReader.ISnapshot =>
        HumanPerformancePropSnapshot(
          prop,
          seconds,
          frame,
          driven,
          (at: number): Readonly<Record<string, number>> =>
            HumanPerformanceObject.state(self, prop, at),
        ),
      site: (id: string, seconds: number): IAutoMovieRigidTransform =>
        HumanPerformanceSite(self, subject, id, seconds, frame),
      restsThrough: (seconds: number): boolean =>
        HumanPerformanceRest(self, subject, seconds),
      launchAt: (seconds: number): IAutoMovieMotionPropLaunch | undefined =>
        HumanPropFlight.active(self, subject, seconds)?.published,
      flightApproach,
      mountAt: (
        seconds: number,
      ):
        | Pick<IAutoMovieMotionHumanProp.IMounted, PlaceDraftedResult>
        | undefined => HumanPerformanceHold.mount(self, subject, seconds),
      holderAt: (
        seconds: number,
      ): IAutoMovieMotionHumanPropReader.IHolder | undefined =>
        HumanPerformanceHold.holder(self, subject, seconds),
      state: (seconds: number): Readonly<Record<string, number>> =>
        HumanPerformanceObject.state(self, prop, seconds),
    };
  };
}

/*
 * The alternatives of `PlaceDraftedResult`'s site.
 */
type PlaceDraftedResult = "prop" | "point";
