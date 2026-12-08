import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require an ordered chain of children attached to the driving bone. */
export function requireHumanSecondaryChain(
  body: IAutoMovieMotionHumanBody,
  driver: AutoMovieHumanoidBone,
  chain: readonly AutoMovieHumanoidBone[],
): void {
  if (chain.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "chain",
      value: chain,
      reason: "a follow needs at least one bone to swing",
      fix: "name the chain's bones from the driver outward",
    });
  chain.forEach((id: AutoMovieHumanoidBone, i: number): void => {
    const parent: AutoMovieHumanoidBone = chain[i - 1] ?? driver;
    const found: IAutoMovieBone | undefined = body.skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.bone === id,
    );
    if (found === undefined || found.parent !== parent)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `chain[${i}]`,
        value: id,
        reason:
          found === undefined
            ? `the body has no bone ${id}`
            : `${id} hangs from ${found.parent ?? "nothing"}, not from ${parent}`,
        fix: "name the chain's bones in order, each the child of the one before, the first a child of the driver",
      });
  });
}
