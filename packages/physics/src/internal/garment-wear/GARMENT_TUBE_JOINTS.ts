import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

/** The joints of the wearer that place each part of the body that cloth goes round. */
export const GARMENT_TUBE_JOINTS: Readonly<
  Record<IAutoMovieGarmentDeclaration.Around, readonly AutoMovieHumanoidBone[]>
> = {
  trunk: [
    "neck",
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ],
  neck: ["neck", "head"],
  head: ["head"],
  nape: [],
  leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
  rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  leftLeg: ["leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "leftFoot"],
  rightLeg: ["leftUpperLeg", "rightUpperLeg", "rightLowerLeg", "rightFoot"],
};
