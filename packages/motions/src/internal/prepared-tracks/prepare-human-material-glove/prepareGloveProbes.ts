import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGloveProbe } from "../../glove-fit/IHumanGloveProbe";
import { HUMAN_HAND_OWN_BONES } from "../../hand-kinematics/HUMAN_HAND_OWN_BONES";
import { preparePlacePreparedBones } from "../../prepared-track-sampling/preparePlacePreparedBones";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { IGloveProbes } from "./IGloveProbes";
import { vector } from "./vector";

/** Prepare the body's own palm, digit and forearm solid bounds. */
export function prepareGloveProbes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bounded: boolean,
): IGloveProbes {
  const segments = body.colliders.segments.filter(({ bone }): boolean =>
    bone === `${side}LowerArm` ||
    (bone.startsWith(side) && HUMAN_HAND_OWN_BONES.test(bone.slice(side.length))));
  // One placement of every probed bone; each segment's frame is its own slot.
  const place = preparePlacePreparedBones(
    body,
    segments.map(
      ({ bone }): AutoMovieHumanoidBone => bone as AutoMovieHumanoidBone,
    ),
  );
  const probes: IHumanGloveProbe[] = segments.flatMap(
    ({ bone, offset, rotation, shapes }, slot: number): IHumanGloveProbe[] => {
      // The filter admits the forearm and the hand's own bones.
      const digit: boolean = bone !== `${side}LowerArm`;
      const local: IAutoMovieRigidTransform = { position: offset, rotation };
      const placed = AutoMovieEngineRigidTransform.preparePoint(local);
      return shapes.map((shape): IHumanGloveProbe => {
        const bounds = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape);
        const box: IAutoMoviePropBox = bounds(ORIGIN);
        const corners: IAutoMovieVector3[] = [box.min.x, box.max.x].flatMap(
          (x: number): IAutoMovieVector3[] =>
            [box.min.y, box.max.y].flatMap((y: number): IAutoMovieVector3[] =>
              [box.min.z, box.max.z].map(
                (z: number): IAutoMovieVector3 => ({ x, y, z }),
              ),
            ),
        );
        return {
          bone: bone as AutoMovieHumanoidBone,
          shape: shape.id,
          digit,
          slot,
          local,
          bounds,
          corners,
          lever: bounded
            ? Math.max(
                ...corners.map((point): number => vector.length(placed(point))),
              )
            : 0,
        };
      });
    },
  );
  return { probes, place };
}
