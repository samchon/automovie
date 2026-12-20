import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A signature bones reader whose named joints sit where `place` puts them at
 * each film second; every other bone is absent. `reads` records each second
 * the motion resolves.
 */
export function signatureBonesReader(
  place: Partial<Record<AutoMovieHumanoidBone, (t: number) => IAutoMovieVector3>>,
  end: number = 1,
  reads: number[] = [],
): IAutoMovieMotionHumanSignature.IBones {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  return {
    subject: "subject",
    motion: {
      end,
      bones: () => (t: number) => {
        reads.push(t);
        const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const [bone, at] of Object.entries(place) as [AutoMovieHumanoidBone, (t: number) => IAutoMovieVector3][])
          resolved[AutoMovieGeometryBoneIndex[bone]] = {
            bone,
            localRotation: identity,
            worldPosition: at(t),
            worldRotation: identity,
          };
        return resolved;
      },
    },
  };
}
