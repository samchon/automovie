import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { prepareHumanPerformancePropSnapshot } from "./HumanPerformancePropSnapshot";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { refuseHumanMissing } from "./refuseHumanMissing";
import { prepareHumanPerformanceRest } from "./HumanPerformanceRest";
import { prepareHumanPerformanceSite } from "./HumanPerformanceSite";
import type { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlight } from "./HumanPropFlight";
import { preparePlaceDemandedHumanPerformer } from "./placeDemandedHumanPerformer";
import { findHumanProp } from "./findHumanProp";

/*
 * The reader of a prop a placed action's context gives
 * (`IAutoMovieMotionHumanActionContext.prop`): the prop, its displayed frame at
 * a film second (over a carrier, a prop this performer carries is read on the
 * pose the action is laid on, never through its own posture), its posed
 * material, launch, flight approach, mount, holder and articulation state.
 * Parameter self: The resolving performance.
 * Parameter own: The placed action's performer.
 * Parameter laid: Over a carrier, the performer's displayed bones at a film
 * second as the overlay is laid on them: the carrier and the overlays placed
 * before it, without it and those after it; none for any other action.
 * Parameter named: The parameter an id was named through, for a refusal.
 * Parameter catching: The flying prop the action declares it takes and its
 * hands (`IAutoMovieMotionHumanPlaying.catching`); none when it takes none.
 * Returns: The reader by prop.
 * When no prop has the subject.
 */
export function HumanPerformancePlaceProp(
  self: IAutoMovieMotionHumanPerformanceState,
  own: string,
  laid:
    | ((
        t: number,
        requested?: readonly AutoMovieHumanoidBone[],
      ) => IAutoMovieResolvedBones)
    | undefined,
  named: (id: string, otherwise: string) => string,
  catching?: IAutoMovieMotionHumanPlaying.ICatching,
): (subject: string) => IAutoMovieMotionHumanPropReader {
  return (subject: string): IAutoMovieMotionHumanPropReader => {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state === undefined)
      throw refuseHumanMissing(
        "prop",
        subject,
        self.props.map(({ prop }): string => prop.subject),
        named(subject, "prop"),
      );
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
      HumanPerformanceRead.prepareProp(self, subject);
    // Read a carried prop on the overlay's base pose for the prop frame and
    // every named contact on it.
    const frame: (t: number) => IAutoMovieRigidTransform = (
      t: number,
    ): IAutoMovieRigidTransform =>
      displayed(
        t,
        laid === undefined
          ? undefined
          : {
              subject: own,
              prepareBones: (
                requested?: readonly AutoMovieHumanoidBone[],
              ): (() => IAutoMovieResolvedBones) =>
                (): IAutoMovieResolvedBones => laid(t, requested),
            },
      );
    const travels: (t: number) => Readonly<Record<string, number>> =
      HumanPerformanceObject.prepareState(self, prop);
    const active: ReturnType<typeof HumanPropFlight.prepareActive> =
      HumanPropFlight.prepareActive(self, subject);

    // The interception places its own catching hands. Its approaching ball
    // leaves them out of the colliders from launch through interception.
    const caught: readonly AutoMovieHumanSide[] =
      catching?.prop === subject ? catching.hands : [];
    function flightApproach(
      t: number,
      before: number,
    ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
      // A sweep reads placed colliders. While placing an interception, put
      // pending paths through its horizon on the same clock before the sweep.
      // The action being solved and a partner waiting on it keep their placed
      // poses under the schedule's existing cycle rule.
      if (self.demand !== undefined && state!.flying === undefined)
        for (const actor of self.people)
          if (actor.performer.subject !== own)
            preparePlaceDemandedHumanPerformer(
              self,
              actor,
              actor.performer.subject,
              (): string => named(subject, "prop"),
              self.meeting?.(actor.performer.subject) !== undefined,
            )(t);

      return HumanPropFlight.prepareApproach(
        self,
        subject,
        caught.map(
          (side: AutoMovieHumanSide): HumanPropCatchHands.IApproach => ({
            subject: own,
            side,
            start: -Infinity,
            end: t,
          }),
        ),
      )(t, before);
    }
    return {
      prop,
      frame,
      snapshot: prepareHumanPerformancePropSnapshot(
        prop,
        frame,
        HumanPerformanceObject.prepareDriven(self, prop),
        travels,
      ),
      site: (id: string, t: number): IAutoMovieRigidTransform =>
        prepareHumanPerformanceSite(self, subject, id, frame)(t),
      restsThrough: prepareHumanPerformanceRest(self, subject),
      launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
        active(t)?.published,
      flightApproach,
      mountAt: HumanPerformanceHold.prepareMount(self, subject),
      holderAt: HumanPerformanceHold.prepareHolder(self, subject),
      state: travels,
    };
  };
}
