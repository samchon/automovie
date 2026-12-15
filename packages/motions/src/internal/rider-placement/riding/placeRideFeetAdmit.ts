import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IRideFootSample } from "./IRideFootSample";

/**
 * Refuse an exact-support request when the displayed sole cannot meet its
 * named surface.
 */
export function placeRideFeetAdmit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  feet: readonly IPlaceRideFeetRideFoot[],
  read: (t: number) => IRideFootSample,
  start: number,
): IAutoMovieResult<null, IAutoMovieMotionError, null> {
  const supports = feet.map((foot: IPlaceRideFeetRideFoot) => {
    const socket: IAutoMovieHumanoidSurfaces.IFrame = context.body.surfaces.sockets[
      foot.side === "left" ? "ballLeft" : "ballRight"
    ];
    return { foot, socket, bone: AutoMovieCoreBoneIndex[socket.bone] };
  });
  // Each foot has its own side and so its own socket bone: none repeats.
  const sockets: AutoMovieHumanoidBone[] = supports.map(
    ({ socket }): AutoMovieHumanoidBone => socket.bone,
  );
  const bones: IHumanPoseBones = preparePoseBones(context.body, sockets);
  const length: number = context.params.duration - start;
  // Keep both legs in solve order even for one socket. The first refused fit
  // leaves the displayed prefix unchanged. The selector retains dependencies
  // after assembling all joint and world goals, including planted arms.
  const resolve = prepareResolveHumanPosture(context.body, [
    ...new Set<AutoMovieHumanoidBone>([...sockets, "leftFoot", "rightFoot"]),
  ]);
  const sampleCount: number = Math.max(1, Math.ceil(length * 24));
  for (let index: number = 0; index <= sampleCount; ++index) {
    const t: number = start + (length * index) / sampleCount;
    const sample: IRideFootSample = read(t);
    const placed: IAutoMovieResolvedBones = bones(resolve(sample.posture).pose);
    const filmT: number = context.offset + t;
    for (const { foot, socket, bone: index } of supports) {
      const bone: IAutoMovieResolvedBone = placed[index]!;
      const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        bone.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, socket.point),
      );
      const gap: number = AutoMovieCoreVector3.distance(
        shown,
        (sample.film === filmT ? sample[foot.side] : undefined) ??
          foot.at(filmT).point,
      );
      if (gap > HUMAN_FOOT_BEARING)
        return refuseHumanMotion({
          kind: "reach",
          axis: "feet",
          value: foot.id,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: HUMAN_FOOT_BEARING,
            unit: "m",
          },
          reason:
            foot.side +
            " sole misses " +
            foot.id +
            " by " +
            (1000 * gap).toFixed(1) +
            " mm at " +
            t.toFixed(2) +
            " s",
          fix: "use a seat and foot support within the performer's seated reach",
        }, filmT, shown);
    }
  }
  return { success: true, value: null };
}
