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
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformancePropSnapshot } from "./HumanPerformancePropSnapshot";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceRest } from "./HumanPerformanceRest";
import { HumanPerformanceSite } from "./HumanPerformanceSite";
import type { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlight } from "./HumanPropFlight";
import { HumanSegmentShown } from "./HumanSegmentShown";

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
      throw HumanPerformanceRead.missing(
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
              ): ReturnType<typeof poseBones> =>
                HumanSegmentShown.laid(
                  person,
                  laid,
                  (): ReturnType<typeof poseBones> =>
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
      // The hands the action declares it takes this prop with are its own to
      // place: left out of the flight from its launch (a sweep starts there)
      // through the interception (`IAutoMovieMotionHumanPropReader`).
      flightApproach: (
        seconds: number,
        before: number,
      ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =>
        HumanPropFlight.approach(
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
        ),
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
