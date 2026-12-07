import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";
import { AutoMovieMotionHumanBody } from "@automovie/motions";

import { humanFixture } from "../../human/fixtures/humanFixture";

/** Prepare the calibrated figure-four rig and chair from the original contact case. */
export function ankleCrossFixture(): {
  body: IAutoMovieMotionHumanBody;
  seat: IAutoMovieMotionHumanSeated.ISeat;
} {
  const { skeleton, profile, anthropometry } = humanFixture.rig("m-average");
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    {
      ...skeleton,
      bones: skeleton.bones.map((bone) => {
        if (bone.bone !== "leftUpperLeg" && bone.bone !== "rightUpperLeg")
          return bone;
        const constraint = AutoMovieEngineKinematics.getConstraint(
          bone.bone,
          bone.constraint ?? null,
        )!;
        return {
          ...bone,
          axes: {
            flexion: { x: -1, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 1 },
            twist: { x: 0, y: 1, z: 0 },
            rotationOrder: "flexion-abduction-twist",
          },
          // Ganokroj et al. (2021), doi:10.1186/s12891-021-04487-z, Table 3:
          // 68.6 degrees was the largest observed male figure-four turn.
          constraint: { ...constraint, twist: { min: -45, max: 68.6 } },
        };
      }),
    },
    profile,
    anthropometry,
  );
  const { ankleHeight, shank, thighRadius } = body.measure;
  return {
    body,
    seat: {
      at: {
        x: 0,
        y: (ankleHeight + shank - thighRadius) * 1.195,
        z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    },
  };
}
