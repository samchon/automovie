import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRide,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IRideFootFrames } from "./IRideFootFrames";
import type { IRideFootSample } from "./IRideFootSample";
import { prepareRideFootFrames } from "./prepareRideFootFrames";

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
    return { foot, socket };
  });
  // Each foot has its own side and so its own socket bone: none repeats.
  const sockets: AutoMovieHumanoidBone[] = supports.map(
    ({ socket }): AutoMovieHumanoidBone => socket.bone,
  );
  const frames: IRideFootFrames = prepareRideFootFrames(context, sockets);
  const length: number = context.params.duration - start;
  const sampleCount: number = Math.max(1, Math.ceil(length * 24));
  for (let index: number = 0; index <= sampleCount; ++index) {
    const t: number = start + (length * index) / sampleCount;
    const sample: IRideFootSample = read(t);
    const placed: readonly IAutoMovieRigidTransform[] = frames.read(
      index,
      t,
      sample.posture,
    );
    const filmT: number = context.offset + t;
    for (const [slot, { foot, socket }] of supports.entries()) {
      const bone: IAutoMovieRigidTransform = placed[slot]!;
      const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        bone.position,
        AutoMovieCoreQuaternion.rotateVector(bone.rotation, socket.point),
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
  frames.admit();
  return { success: true, value: null };
}
