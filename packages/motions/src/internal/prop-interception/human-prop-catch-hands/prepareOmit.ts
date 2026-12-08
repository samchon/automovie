import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { catchSphereHandPart } from "../catchSphereHandPart";
import type { IApproach as IHumanPropCatchHandsApproach } from "./IApproach";
import type { IReserved } from "./IReserved";

/**
 * Remove reserved hands and fingers from the current fresh sweep reading.
 */
export function prepareOmit(
  approach: readonly IHumanPropCatchHandsApproach[],
): (t: number, bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones {
  const hands: readonly IReserved[] = approach.map(
    ({ side, start, end }: IHumanPropCatchHandsApproach): IReserved => ({
      start,
      end,
      parts: AutoMovieEngineBoneNames.map(
        (bone: AutoMovieHumanoidBone): boolean =>
          catchSphereHandPart(bone, side),
      ),
    }),
  );
  return (
    t: number,
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieResolvedBones =>
    bones.map(
      (
        bone: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieResolvedBone | undefined =>
        bone !== undefined &&
        hands.some(
          ({ start, end, parts }: IReserved): boolean =>
            start <= t &&
            t < end &&
            parts[AutoMovieEngineBoneIndex[bone.bone]]!,
        )
          ? undefined
          : bone,
    );
}
