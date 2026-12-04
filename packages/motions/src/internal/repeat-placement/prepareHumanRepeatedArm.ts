import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { humanStrokeArm } from "../../compose/internal/humanStrokeArm";
import { humanStrokeSide } from "../../compose/internal/humanStrokeSide";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { humanReachPathKeys } from "../reach-placement/humanReachPathKeys";
import { prepareHumanReachPath } from "../reach-placement/prepareHumanReachPath";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";

/** Prepare the repeated arm path, preserving its underlying hold and event times. */
export function prepareHumanRepeatedArm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const side: AutoMovieHumanSide = humanStrokeSide(
    context,
    props.stroke,
    props.effector,
  );
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const held: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal = prepareHeld(context, side);
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  // The draws a goal's reaching reads (a partner's reaction time).
  const reactions: IAutoMovieMotionHumanVariation.IUse[] = [];
  const stroked: ReturnType<typeof humanStrokeArm> = humanStrokeArm(context, {
    stroke: props.stroke,
    ...(props.effector === undefined ? {} : { effector: props.effector }),
    count: props.count,
    start,
    end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
    ...(props.events === undefined ? {} : { events: props.events }),
    base: held,
    reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
      prepareHumanReachTrajectoryArm(context, {
        side,
        goal,
        shape: "relaxed",
        opening: start,
        contact: start,
        back: 0,
        uses,
        variations: reactions,
      }),
  });
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const path: (t: number) => IAutoMovieRigidTransform = prepareHumanReachPath(
    stroked.hold.read,
    under,
    held(context.entry.posture).rotation!,
  );
  const times: readonly IStrokeTime[] = humanReachPathKeys(path, stroked.stops);
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context);
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        start,
        end,
        body: context.body,
        limb,
        command: "AutoMovieMotionHumanRepeat.of",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: times.map(({ type, time }: IStrokeTime): IHumanLimbKey => {
          const beneath: IAutoMovieMotionHumanPosture = under(time);
          const goal: IAutoMovieHumanLimbGoal = stroked.hold.read(
            beneath,
            time,
          );
          return {
            type,
            time,
            goal: {
              ...goal,
              rotation: (goal.rotation ?? held(beneath).rotation)!,
            },
            pose: resolve(beneath),
          };
        }),
      }),
    ],
    events: stroked.events,
    defaults: [...stroked.uses, ...uses],
    variations: [...stroked.variations, ...reactions],
  });
}

/** Resolve the held arm goal, or derive it from the posed wrist and elbow. */
function prepareHeld(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const left: boolean = side === "left";
  const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const elbow: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const elbowIndex: number = AutoMovieEngineBoneIndex[elbow];
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(context.body, [
    hand,
    elbow,
  ]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const goal: IAutoMovieHumanLimbGoal | undefined = left
      ? posture.limbs.leftArm
      : posture.limbs.rightArm;
    if (goal !== undefined) return goal;
    const bones: IAutoMovieResolvedBones = posed(posture);
    const wrist: IAutoMovieResolvedBone = bones[handIndex]!;
    return {
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      bend: bones[elbowIndex]!.worldPosition,
    };
  };
}

/** A stroke key's stop or pass time. */
interface IStrokeTime {
  type: "stop" | "pass";
  time: number;
}
