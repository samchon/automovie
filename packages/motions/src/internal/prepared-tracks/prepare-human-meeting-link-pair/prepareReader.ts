import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  prepareAssembleHumanPosture,
} from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";

/** Read the paired leader's actual authored tracks while fitting the follower. */
export function prepareReader(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart,
  end: number,
): IAutoMovieMotionHumanPerformerReader {
  const read = prepareHumanBeneath({ ...context, beneath: [part] }, end);
  const assemble = prepareAssembleHumanPosture(context.body);
  function posture(film: number): IAutoMovieMotionHumanPosture {
    return read(film - context.offset);
  }
  return {
    body: context.body,
    posture,
    root(film: number): IAutoMovieMotionHumanActionContext.IRoot {
      const { root, yaw } = posture(film);
      return { position: root, yaw };
    },
    prepareBones(requested?: readonly AutoMovieHumanoidBone[]): (film: number) => IAutoMovieResolvedBones {
      const bones = preparePoseBones(context.body, requested);
      return (film: number): IAutoMovieResolvedBones =>
        bones(assemble(posture(film)).pose);
    },
  };
}
