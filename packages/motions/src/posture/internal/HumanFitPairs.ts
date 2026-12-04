import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanFitPairsCapsule } from "../../internal/collider-distance/IHumanFitPairsCapsule";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";

/*
 * The pairs a body's deep fold brings together.
 * Parameter body: The body.
 * Returns: The pairs.
 */
export function HumanFitPairs(
  body: IAutoMovieMotionHumanBody,
): IHumanFitPairsPair[] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const sides: readonly ["left", "right"] = ["left", "right"];
  function capsule(
    bone: AutoMovieHumanoidBone,
    end: AutoMovieHumanoidBone,
    radius: number,
  ): IHumanFitPairsCapsule {
    return { bone, end, radius };
  }
  const out: IHumanFitPairsPair[] = [];
  for (const s of sides)
    for (const o of sides) {
      const thigh: IHumanFitPairsCapsule = capsule(
        `${o}UpperLeg`,
        `${o}LowerLeg`,
        m.thighRadius,
      );
      const forearm: IHumanFitPairsCapsule = capsule(
        `${s}LowerArm`,
        `${s}Hand`,
        m.forearmRadius,
      );
      out.push(
        {
          a: capsule(`${s}UpperArm`, `${s}LowerArm`, m.upperArmRadius),
          b: thigh,
        },
        { a: forearm, b: thigh },
        { a: forearm, b: capsule(`${o}LowerLeg`, `${o}Foot`, m.shankRadius) },
      );
    }

  // The chest is read as a capsule from its joint to the neck's, as deep as
  // half the chest's depth, against each thigh.
  for (const o of sides)
    out.push({
      a: capsule("chest", "neck", m.chestDepth / 2),
      b: capsule(`${o}UpperLeg`, `${o}LowerLeg`, m.thighRadius),
    });
  return out;
}
