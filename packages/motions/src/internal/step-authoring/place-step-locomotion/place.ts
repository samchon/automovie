import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { admitStepMovingOpening } from "../prepare-step-locomotion-turn/admitStepMovingOpening";
import type { IStepLocomotionStage as IPlaceStepLocomotionStepLocomotionStage } from "./IStepLocomotionStage";
import { placeEvents as placeStepLocomotionPlaceEvents } from "./placeEvents";

/** Place the gait reads, named footfalls, and bearing windows on one clock. */
export function place(
  entry: IAutoMovieMotionHumanEntryState,
  stages: readonly IPlaceStepLocomotionStepLocomotionStage[],
  arrival: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const first: IPlaceStepLocomotionStepLocomotionStage = stages[0]!;
  if (first.moving === true) admitStepMovingOpening(first.start);
  const last: IPlaceStepLocomotionStepLocomotionStage = stages.at(-1)!;
  const stageAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stages.length,
      (index: number): number => stages[index]!.start,
    );
  function prepareRead(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const reads: readonly IAutoMovieMotionHumanActionPlan.Read[] = stages.map(
      ({ plan }): IAutoMovieMotionHumanActionPlan.Read =>
        channels === undefined
          ? plan.posture
          : (plan.preparePosture?.(channels) ?? plan.posture),
    );
    const settled: IAutoMovieMotionHumanPosture = reads.at(-1)!(last.plan.end);
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      if (t >= arrival) return settled;
      const index: number = stageAt(t) - 1;
      if (index < 0) return entry.posture;
      return reads[index]!(t - stages[index]!.start, projection, evaluation);
    };
  }
  return prepareHumanPlan({
    end,
    posture: prepareRead(),
    preparePosture: prepareRead,
    hands: (["left", "right"] as const).filter((side) =>
      stages.some(({ plan }) => plan.hands?.includes(side)),
    ),
    events: placeStepLocomotionPlaceEvents(stages, last),
    contacts: stages.flatMap((stage, index): IAutoMovieMotionHumanContactWindow[] => {
      const { start, plan }: IPlaceStepLocomotionStepLocomotionStage = stage;
      const boundary: number = stages[index + 1]?.start ?? end;
      function share(ratio: number): number {
        return (start + plan.end * ratio) / end;
      }
      return plan.contacts.map(
        (contact): IAutoMovieMotionHumanContactWindow => ({
          ...contact,
          start:
            stage === first && contact.start === 0 ? 0 : share(contact.start),
          end: contact.end === 1 ? boundary / end : share(contact.end),
        }),
      );
    }),
    base: { kind: "standing" },
    ...(first.plan.holds === undefined
      ? {}
      : {
          holds: first.plan.holds.map(
            (hold): IAutoMovieMotionPropHold => ({
              ...hold,
              start:
                hold.start === 0
                  ? 0
                  : (first.start + first.plan.end * hold.start) / end,
            }),
          ),
        }),
    defaults: stages.flatMap(({ plan }) => plan.defaults ?? []),
    variations: stages.flatMap(({ plan }) => plan.variations ?? []),
  });
}
