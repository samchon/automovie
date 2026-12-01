import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { chooseHumanTouchStance } from "../../compose/internal/chooseHumanTouchStance";
import { humanTouchStanceReaches } from "../../compose/internal/humanTouchStanceReaches";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { solveHumanTouchStance } from "../../compose/internal/solveHumanTouchStance";
import { pickUpAdjust } from "../../handling/internal/pickUpAdjust";
import type { pickUpPosture } from "../../handling/internal/pickUpPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A touch's stance, chosen between two candidates in this order as Vahrenkamp
 * et al. 2013's Algorithm 1 tries base poses
 * (`chooseHumanTouchStance`): the existing base, and, for a
 * grounded performer with an external target, one step. The arm keeps the very
 * same target and the step uses the pick-up's reach adjustment, on the reach
 * and return portions of the touch's clock.
 * Parameter props: The touch's standing reach and wrist goal.
 * Parameter mayStep: Whether both feet bear the touch and the target is external.
 * Returns: The stance and the corresponding base builder.
 * The planted reach's refusal, followed by the step's,
 * when neither candidate reaches.
 */
export function touchStance(
  props: IAutoMovieMotionHumanTouchStance.IProps,
  mayStep: boolean,
): touchStance.IChosen {
  const feet: IAutoMovieMotionHumanRise.Stance | undefined = props.feet;
  return chooseHumanTouchStance<
    touchStance.Base,
    touchStance.IChosen
  >({
    candidates:
      mayStep && feet !== undefined ? ["planted", "stepped"] : ["planted"],
    reach: (base: touchStance.Base): touchStance.IChosen =>
      base === "planted"
        ? {
            stance: solveHumanTouchStance(props),
            base: planted,
          }
        : stepped(props, feet!),
  });
}

/*
 * Types shared by the touch and its base selection.
 */
export namespace touchStance {
  /*
   * The entry and optional carrier a base may read.
   */
  export type IContext = Pick<
    IAutoMovieMotionHumanActionContext,
    TouchStanceContext
  >;

  /*
   * The candidate bases a touch's stance is chosen among.
   */
  export type Base = "planted" | "stepped";

  /*
   * The chosen stance and the same base it was solved on.
   */
  export interface IChosen {
    /*
     * The pose and remaining motions of the shoulder, heels and trunk.
     */
    stance: IAutoMovieMotionHumanTouchStance.IStance;

    /*
     * Builds the base over the touch's clock and its own support windows.
     */
    base: (
      context: IContext,
      clock: IAutoMovieMotionClock,
    ) => IAutoMovieMotionHumanActionPlan;
  }
}

/*
 * Builds the ordinary held or carried base.
 */
function planted(
  context: touchStance.IContext,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanActionPlan {
  return humanBaseUnder(context, clock.duration);
}

/*
 * The stepped candidate: the pick-up's one step toward the wrist's goal whose
 * landed stance reaches, its feet rolling onto the forefeet after they land.
 * A reach refusal when no step of the adjustment lands a
 * stance that reaches.
 */
function stepped(
  props: IAutoMovieMotionHumanTouchStance.IProps,
  feet: IAutoMovieMotionHumanRise.Stance,
): touchStance.IChosen {
  const {
    body,
    standing,
    side,
    share,
    wrist,
  }: IAutoMovieMotionHumanTouchStance.IProps = props;
  const length: number = body.measure.upperArm + body.measure.forearm;
  const placements: NonNullable<
    IAutoMovieMotionHumanTouchStance.IProps["placements"]
  > = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanRise.Stance => ({
    left: {
      ankle: posture.limbs.leftLeg?.point ?? feet.left.ankle,
      rotation: posture.limbs.leftLeg?.rotation ?? feet.left.rotation,
    },
    right: {
      ankle: posture.limbs.rightLeg?.point ?? feet.right.ankle,
      rotation: posture.limbs.rightLeg?.rotation ?? feet.right.rotation,
    },
  });
  // The props every candidate shares; a candidate adds its posture and feet.
  const shared: IAutoMovieMotionHumanTouchStance.IProps = {
    ...props,
    placements,
  };
  function candidate(
    posture: IAutoMovieMotionHumanPosture,
    heels?: IAutoMovieMotionHumanTouchStance.IProps["heels"],
  ): IAutoMovieMotionHumanTouchStance.IStance {
    return solveHumanTouchStance({
      ...shared,
      standing: posture,
      feet: placements(posture),
      ...(heels === undefined ? {} : { heels }),
    });
  }
  const stride: pickUpPosture.IStance | null = pickUpAdjust.stepped(
    { body },
    side,
    wrist(standing, 0),
    {
      posture: standing,
      at: (): IAutoMovieMotionHumanPosture => standing,
      lower: (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => posture,
    },
    undefined,
    share * length,
    (posture: IAutoMovieMotionHumanPosture): boolean =>
      humanTouchStanceReaches(candidate, posture),
  );
  if (stride === null || stride.step === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: share * length,
      reason:
        "no step of the pick-up's reach adjustment lands a stance whose arm reaches the target",
      fix: "move the target nearer the performer",
    });
  const landed: number = stride.step.on;
  const stance: IAutoMovieMotionHumanTouchStance.IStance = candidate(
    stride.posture,
    (clock: IAutoMovieMotionClock, t: number): number => {
      // A foot rolls onto the forefoot after it lands, and returns flat
      // before the reverse swing leaves the ground.
      const ready: number = clock.at("ready");
      const relax: number = clock.at("relax");
      const up: number =
        clock.at("start") + (ready - clock.at("start")) * landed;
      const flat: number = relax + (clock.at("end") - relax) * (1 - landed);
      return (
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (t - up) / (ready - up),
        ) -
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (t - relax) / (flat - relax),
        )
      );
    },
  );
  return {
    stance,
    base: (
      _context: touchStance.IContext,
      clock: IAutoMovieMotionClock,
    ): IAutoMovieMotionHumanActionPlan => {
      const ready: number = clock.at("ready");
      const relax: number = clock.at("relax");
      const weight: ReturnType<typeof prepareMotionClockEnvelope> =
        prepareMotionClockEnvelope(clock, ["start", "ready"], ["relax", "end"]);
      return {
        duration: clock.duration,
        events: [],
        contacts: pickUpAdjust.plants(
          stride,
          ready,
          relax,
          clock.duration - relax,
          1,
        ),
        posture: (t, _channels): IAutoMovieMotionHumanPosture =>
          stride.at(weight(t)),
      };
    },
  };
}

/*
 * The alternatives of `TouchStanceContext`'s site.
 */
type TouchStanceContext = "carrier" | "entry";
