import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanBeneathLimbKeys } from "./IHumanBeneathLimbKeys";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { prepareFrameHumanBone } from "../action-preparation/prepareFrameHumanBone";

/*
 * A goal as the key a limb track fits: on the pose the parts beneath show at
 * its second, with the middle joint's place there as its pole unless the goal
 * declares one, and with its input's frame as the evaluator reads it then.
 */
export function prepareFitHumanBeneathKey(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IHumanBeneathLimbKeys, "limb" | "input">,
): (key: IHumanBeneathLimbKey) => IHumanLimbKey {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const { input }: Pick<IHumanBeneathLimbKeys, "input"> = props;
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const lower: (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform = prepareFrameHumanBone(
    body,
    body.chains[props.limb]!.chain.lower,
  );
  const carried: (t: number) => IAutoMovieRigidTransform | undefined =
    input === undefined
      ? (): undefined => undefined
      : prepareCarried(context, input);
  return (key: IHumanBeneathLimbKey): IHumanLimbKey => {
    const pose: IAutoMoviePose = assemble(beneath(key.time)).pose;
    const middle: IAutoMovieVector3 = lower(
      body.poseResolution.read(pose),
    ).position;
    const frame: IAutoMovieRigidTransform | undefined = carried(key.time);
    return {
      type: key.type,
      time: key.time,
      goal: {
        point: key.point,
        rotation: key.rotation,
        bend:
          key.bend ??
          (frame === undefined
            ? middle
            : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(middle)),
      },
      pose,
      ...(key.velocity === undefined ? {} : { velocity: key.velocity }),
      ...(key.after === undefined ? {} : { after: key.after }),
      ...(frame === undefined ? {} : { frame }),
    };
  };
}

/*
 * An input's frame as the evaluator reads it at a second.
 */
function prepareCarried(
  context: IAutoMovieMotionHumanActionContext,
  { target, delay }: IAutoMovieMotionHumanPreparedInput,
): (t: number) => IAutoMovieRigidTransform {
  const late: number = delay ?? 0;
  const frame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target });
  return (t: number): IAutoMovieRigidTransform => frame(t - late);
}
