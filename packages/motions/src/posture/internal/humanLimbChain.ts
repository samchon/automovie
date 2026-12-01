import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMoviePlantChain,
} from "@automovie/interface";

/*
 * The chain of a limb.
 * Parameter limb: The limb.
 * Returns: Its three bones.
 */
export function humanLimbChain(limb: AutoMovieHumanLimb): IAutoMoviePlantChain {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  return limb.endsWith("Arm")
    ? {
        upper: `${side}UpperArm`,
        lower: `${side}LowerArm`,
        effector: `${side}Hand`,
      }
    : {
        upper: `${side}UpperLeg`,
        lower: `${side}LowerLeg`,
        effector: `${side}Foot`,
      };
}
