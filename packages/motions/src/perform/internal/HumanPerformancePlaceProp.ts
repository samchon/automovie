import { AutoMovieEngineBoneNames } from "@automovie/engine";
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

import { HUMAN_PERFORMANCE_PROP_FLIGHT } from "../../internal/prop-flight/HUMAN_PERFORMANCE_PROP_FLIGHT";
import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "../../internal/material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import {
  prepareHumanObjectState,
} from "../../internal/object-articulation/prepareHumanObjectState";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import type { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlight } from "./HumanPropFlight";
import type { IHumanPerformancePropFlightReader } from "../../internal/prop-flight/IHumanPerformancePropFlightReader";
import type {
  IHumanPerformancePropMaterialReader,
} from "../../internal/material-contact/site/IHumanPerformancePropMaterialReader";
import type { IHumanPerformancePropSnapshot } from "../../internal/material-contact/site/IHumanPerformancePropSnapshot";
import {
  findHumanProp,
} from "../../internal/action-placement";
import {
  prepareHumanPerformancePropSnapshot,
} from "../../internal/performance-state/prepareHumanPerformancePropSnapshot";
import { prepareHumanPerformanceRest } from "../../internal/human-performance-reading/prepareHumanPerformanceRest";
import { prepareHumanPropSites } from "../../internal/prop-contact/prepareHumanPropSites";
import { preparePlaceDemandedHumanPerformer } from "../../internal/human-performance-reading/preparePlaceDemandedHumanPerformer";
import { refuseHumanMissing } from "../../internal/human-performance-reading/refuseHumanMissing";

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
        requested?: readonly AutoMovieHumanoidBone[],
      ) => (t: number) => IAutoMovieResolvedBones)
    | undefined,
  named: (id: string, otherwise: string) => string,
  catching?: IAutoMovieMotionHumanPlaying.ICatching,
): (subject: string) => IHumanPerformancePropMaterialReader {
  const demands: ((t: number) => IAutoMovieResolvedBones)[] = [];
  function bones(index: number, t: number): IAutoMovieResolvedBones {
    const read = (demands[index] ??= laid!([AutoMovieEngineBoneNames[index]!]));
    return read(t);
  }
  return (subject: string): IHumanPerformancePropMaterialReader &
    IHumanPerformancePropFlightReader => {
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
    const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(self, subject);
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
              bones: (bone) => bones(bone, t),
            },
      );
    const travels: (t: number) => Readonly<Record<string, number>> =
      prepareHumanObjectState(self, prop);
    const active: ReturnType<typeof HumanPropFlight.prepareActive> =
      HumanPropFlight.prepareActive(self, subject);

    // The interception places its own catching hands. Its approaching ball
    // leaves them out of the colliders from launch through interception.
    const caught: readonly AutoMovieHumanSide[] =
      catching?.prop === subject ? catching.hands : [];
    const ordinaryApproach =
      caught.length === 0
        ? HumanPropFlight.prepareApproach(self, subject)
        : undefined;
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
            )(t, self.meeting?.(actor.performer.subject) !== undefined);

      if (ordinaryApproach !== undefined) return ordinaryApproach(t, before);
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
    const snapshot: (t: number) => IHumanPerformancePropSnapshot =
      prepareHumanPerformancePropSnapshot(prop, frame, (t) => state.travel(t));
    const prepareSite = prepareHumanPropSites(state, frame);
    return {
      prop,
      frame,
      snapshot: (t: number): IAutoMovieMotionHumanPropReader.ISnapshot => {
        const { frame, posed } = snapshot(t);
        return { frame, posed };
      },
      [HUMAN_PERFORMANCE_PROP_MATERIAL]: {
        fixed: prop.poseAt === undefined && prop.articulate === undefined,
        snapshot,
        prepareSite,
      },
      prepareSite,
      restsThrough: prepareHumanPerformanceRest(self, subject),
      launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
        active(t)?.published,
      [HUMAN_PERFORMANCE_PROP_FLIGHT]: () =>
        HumanPropFlight.prepareOwnership(self, state),
      flightApproach,
      mountAt: HumanPerformanceHold.prepareMount(self, subject),
      holderAt: HumanPerformanceHold.prepareHolder(self, subject),
      gripClosesAt: HumanPerformanceHold.prepareGripClosure(self, subject),
      wearerAt: HumanPerformanceHold.prepareWearer(self, subject),
      state: travels,
    };
  };
}
