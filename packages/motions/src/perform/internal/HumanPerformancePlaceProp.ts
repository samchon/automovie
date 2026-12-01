import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformancePropSnapshot } from "./HumanPerformancePropSnapshot";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { refuseHumanMissing } from "./refuseHumanMissing";
import { HumanPerformanceRest } from "./HumanPerformanceRest";
import { HumanPerformanceSite } from "./HumanPerformanceSite";
import type { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlight } from "./HumanPropFlight";
import { placeDemandedHumanPerformer } from "./placeDemandedHumanPerformer";
import { findHumanProp } from "./findHumanProp";

/*
 * The reader of a prop a placed action's context gives
 * (`IAutoMovieMotionHumanActionContext.prop`): the prop, its displayed frame at
 * a film second (over a carrier, a prop this performer carries is read on the
 * pose the action is laid on, never through its own posture), its posed
 * material, launch, flight approach, mount, holder and articulation state.
 * Parameter self: The resolving performance.
 * Parameter own: The placed action's performer.
 * Parameter named: The parameter an id was named through, for a refusal.
 * Parameter catching: The flying prop the action declares it takes and its
 * hands (`IAutoMovieMotionHumanPlaying.catching`); none when it takes none.
 * Returns: The reader by prop.
 * When no prop has the subject.
 */
export function HumanPerformancePlaceProp(
  self: IAutoMovieMotionHumanPerformanceState,
  own: string,
  named: (id: string, otherwise: string) => string,
  catching?: IAutoMovieMotionHumanPlaying.ICatching,
): (subject: string) => IAutoMovieMotionHumanPropReader {
  return (subject: string): IAutoMovieMotionHumanPropReader => {
    const found: IAutoMovieMotionHumanProp | undefined =
      findHumanProp(self, subject)?.prop;
    if (found === undefined)
      throw refuseHumanMissing(
        "prop",
        subject,
        self.props.map(({ prop }): string => prop.subject),
        named(subject, "prop"),
      );
    // Bound after narrowing: the hoisted `driven` below reads it.
    const prop: IAutoMovieMotionHumanProp = found;
    function frame(seconds: number): IAutoMovieRigidTransform {
      return HumanPerformanceRead.prop(self, subject, seconds);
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
      if (self.demand !== undefined && findHumanProp(self, subject)?.flying === undefined)
        for (const actor of self.people)
          if (actor.performer.subject !== own)
            placeDemandedHumanPerformer(
              self,
              actor,
              actor.performer.subject,
              seconds,
              (): string => named(subject, "prop"),
              self.meeting?.(actor.performer.subject) !== undefined,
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
