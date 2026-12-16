import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { HUMAN_PROP_ADMISSION } from "../../action-placement/HUMAN_PROP_ADMISSION";
import type { IHumanAdmissionReader } from "../../action-placement/IHumanAdmissionReader";
import { HANDS } from "../../apparel/overhead/prepare-human-helmet-approach/HANDS";
import { STILL_FINGERS } from "../../apparel/overhead/prepare-human-helmet-approach/STILL_FINGERS";
import { digitKey } from "../../apparel/overhead/prepare-human-helmet-approach/digitKey";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanGripFingers } from "../../partner-exchange/prepareHumanGripFingers";
import type { IShareApproach } from "./IShareApproach";
import type { IShareFitKey } from "./IShareFitKey";
import { prepareShareOpening } from "./prepareShareOpening";
import { prepareShareProjection } from "./prepareShareProjection";

/**
 * Start each reach at the displayed wrist in the stationary prop frame.
 * The shared fit supplies the closing key on the recruited posture. Both
 * segments then meet at the same wrist pose with zero velocity.
 */
export function prepareShareApproach(
  context: IAutoMovieMotionHumanActionContext,
  model: IAutoMovieMotionHumanPropReader,
  first: IShareFitKey,
  owned?: WeakSet<IAutoMoviePose>,
): IAutoMovieResult<IShareApproach, IAutoMovieMotionError, null> {
  const { frame }: IShareFitKey = first;
  const start: number = context.entry.time;
  const end: number = context.offset + first.time;
  function mismatch(reader: IAutoMovieMotionHumanPropReader): number | undefined {
    const times: readonly number[] = reader.restsThrough?.(end, start) === true ? [start] : [start, end];
    for (const time of times) {
      const displayed: IAutoMovieRigidTransform = reader.frame(time);
      if (
        AutoMovieCoreVector3.distance(frame.position, displayed.position) > AutoMovieCoreFilmTolerance.SITE ||
        AutoMovieCoreQuaternion.angle(frame.rotation, displayed.rotation) >
          (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180
      ) return time;
    }
    return undefined;
  }
  const admit: IHumanAdmissionReader[typeof HUMAN_PROP_ADMISSION] =
    (model as IHumanAdmissionReader)[HUMAN_PROP_ADMISSION];
  const failure: number | undefined = admit === undefined ? mismatch(model) : admit(mismatch);
  if (failure !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "path[0].pose",
      value: frame,
      reason: "the shared course would move the prop before the hands close",
      fix: "start the course at the displayed prop pose",
    }, failure, frame.position);
  const peak: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.preshapePeak" });
  const ready: number = first.time * peak.value;
  const pose: typeof context.entry.pose = context.entry.pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, HANDS)(pose);
  const relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(frame);
  const point: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(frame);
  const hands: Partial<Record<AutoMovieHumanSide, ReturnType<IShareApproach["hand"]>>> = {};
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const value: IShareApproach = {
    opening: prepareShareOpening(body),
    projection: prepareShareProjection(body, owned),
    input: {
      name: `custody.share.approach:${model.prop.subject}`,
      target: { type: "world", transform: frame },
    },
    defaults: [peak.use],
    hand(side: AutoMovieHumanSide): ReturnType<IShareApproach["hand"]> {
      const prepared = hands[side];
      if (prepared !== undefined) return prepared;
      const wrist: IAutoMovieRigidTransform = relative(
        AutoMovieCoreRigidTransform.bone(bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!),
      );
      const entered: ReturnType<ReturnType<typeof prepareHumanGripFingers>> =
        prepareHumanGripFingers(side)(pose);
      const open: ReturnType<typeof HumanHandShape> = HumanHandShape(side, "flat");
      const reach: ReturnType<IShareApproach["hand"]> = {
        keys: [{
          type: "stop",
          time: 0,
          pose,
          frame,
          goal: {
            point: wrist.position,
            rotation: wrist.rotation,
            bend: point(bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition),
            reach: "exact",
          },
        }],
        fingers: (bone, closed) => [
          digitKey(0, entered[bone] ?? STILL_FINGERS),
          digitKey(ready, open[bone] ?? STILL_FINGERS),
          digitKey(first.time, closed),
        ],
      };
      hands[side] = reach;
      return reach;
    },
  };
  return { success: true, value };
}
