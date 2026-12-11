import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

import type {
  AutoMovieHumanLimb,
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
  IAutoMovieRigidTransform,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPathKeys } from "../prepared-tracks/prepareHumanPathKeys";
import { prepareHumanReachPath } from "../reach-placement/prepareHumanReachPath";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IStrokeTime } from "./IStrokeTime";
import type { IHumanStrokeStroked } from "./IHumanStrokeStroked";
import { humanStrokeArm } from "./humanStrokeArm";
import { humanStrokeSide } from "./humanStrokeSide";
import { prepareHeld } from "./prepareHeld";

/** Prepare the repeated arm path, preserving its underlying hold and event times. */
export function prepareHumanRepeatedArm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  start: number,
  end: number,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const admitted: IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, null> = readHumanValidation(context, (): AutoMovieHumanSide =>
    humanStrokeSide(context, props.stroke, props.effector), start);
  if (!admitted.success) return admitted;
  const side: AutoMovieHumanSide = admitted.value;
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const held: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal = prepareHeld(context, side);
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  // The draws a goal's reaching reads (a partner's reaction time).
  const reactions: IAutoMovieMotionHumanVariation.IUse[] = [];
  const prepared: ReturnType<typeof humanStrokeArm> = humanStrokeArm(context, {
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
  if (!prepared.success) return prepared;
  const stroked: IHumanStrokeStroked = prepared.value;
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const path: (t: number) => IAutoMovieRigidTransform = prepareHumanReachPath(
    stroked.hold.read,
    under,
    held(context.entry.posture).rotation!,
  );
  const keyed: ReturnType<typeof prepareHumanPathKeys> = prepareHumanPathKeys(
    path,
    stroked.stops,
  );
  let times: readonly IStrokeTime[];
  if (keyed.success) times = keyed.value;
  else {
    const prefix: readonly IStrokeTime[] | null = keyed.value;
    if (prefix === null) return { ...keyed, value: null };
    times = prefix;
  }
  const admittedEnd: number = keyed.success ? end : times.at(-1)!.time;
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context);
  const track: ReturnType<typeof readHumanValidation<ReturnType<typeof prepareHumanLimbTrack>>> = readHumanValidation(context, (): ReturnType<typeof prepareHumanLimbTrack> => prepareHumanLimbTrack({
        start,
        end: admittedEnd,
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
  }), start);
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(prepared.warnings ?? []),
    ...(keyed.warnings ?? []),
    ...(track.warnings ?? []),
  ];
  const metadata: Pick<typeof track, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  if (!track.success)
    return {
      success: false,
      value: null,
      errors: [...(keyed.success ? [] : keyed.errors), ...track.errors],
      ...metadata,
    };
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [track.value],
    events: keyed.success
      ? stroked.events
      : stroked.events.filter(({ time }: IHumanStrokeStroked["events"][number]): boolean => time <= admittedEnd),
    defaults: [...stroked.uses, ...uses],
    variations: [...stroked.variations, ...reactions],
  });
  return keyed.success
    ? { success: true, value, ...metadata }
    : { ...keyed, value, ...metadata };
}
