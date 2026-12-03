import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSceneStillResponse,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { STAND_SETTLE } from "../../compose/locomotion/STAND_SETTLE";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Hold the listener's displayed standing pose over the response window. */
export function sceneResponseStill(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanSceneStillResponse, "hold">
  >,
): IAutoMovieMotionHumanPrepared {
  const hold: number = AutoMovieMotionHumanRefusal.Bound.above(
    "hold",
    context.params.hold,
    0,
    "s",
  );
  // Keep the stand's settled cue on the same clock as before.
  const settle: number = Math.min(STAND_SETTLE, hold);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "settling", length: settle, fixed: true, event: false },
        { name: "settled", length: hold - settle, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: responseBase(context, phases),
    parts: [],
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
  });
}

/** Hear the cue, turn the eyes and head, then hold the speaker's face. */
export function sceneResponseLook(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanLook.IParams, "target">
  >,
): IAutoMovieMotionHumanPrepared {
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    context.params,
  );
  const shift: IAutoMovieMotionHumanLook.IMeasured =
    AutoMovieMotionHumanLook.prepareMeasure(context, {
      target,
      cue: "signal",
      recruit: "head",
    })(0);
  const reaction: IAutoMovieMotionHumanVariation.IReacted =
    AutoMovieMotionHumanVariation.reaction(context, {
      sense: "heard",
      stimulus: "look.cue",
    });
  const hold: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: LOOK_HOLD });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "react" | "turn" | "track" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "react", length: reaction.delay, still: true, event: false },
      {
        name: "turn",
        length: Math.max(shift.eyes, shift.head, shift.trunk),
        fixed: true,
        event: false,
      },
      { name: "track", length: hold.value, still: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: responseBase(context, phases),
    parts: [
      AutoMovieMotionHumanLook.at(context, {
        phases,
        target,
        recruit: "head",
        cue: "signal",
        track: "live",
        start: "turn",
        end: "end",
        fall: 0,
      }),
      prepareHumanPart({ variations: [...reaction.uses, hold.use] }),
    ],
    interrupts: {
      stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      walk: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    overlay: true,
  });
}

/** Keep the entry pose and supports, leaving occupied limbs to custody. */
function responseBase(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
): IAutoMovieMotionHumanPreparedPart {
  if (context.carrier !== undefined)
    return AutoMovieMotionHumanBase.entered(context, { phases });
  AutoMovieMotionHumanBase.requireStanding(context);

  const { entry }: IAutoMovieMotionHumanActionContext = context;
  const { left, right }: IAutoMovieMotionHumanEntryState["holds"] = entry.holds;
  if (left === undefined && right === undefined)
    return AutoMovieMotionHumanBase.entered(context, { phases });

  const joints: IAutoMovieJointPose[] = entry.pose.joints.filter(
    ({ bone }: IAutoMovieJointPose): boolean => {
      const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
      return (
        (left === undefined ||
          (channel !== "leftArm" && channel !== "leftHand")) &&
        (right === undefined ||
          (channel !== "rightArm" && channel !== "rightHand"))
      );
    },
  );
  const supports: IAutoMovieMotionHumanEntryState.ISupport[] =
    entry.supports.filter(
      ({ part }: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        (part !== "leftHand" || left === undefined) &&
        (part !== "rightHand" || right === undefined),
    );
  return AutoMovieMotionHumanBase.entered(
    { ...context, entry: { ...entry, pose: { ...entry.pose, joints }, supports } },
    { phases },
  );
}

// The Everyday look's two-fixation dwell (Henderson 2003, Trends Cogn Sci 7:498).
const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};
