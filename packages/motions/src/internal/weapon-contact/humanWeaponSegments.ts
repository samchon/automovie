import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";
import { humanWeaponGirthArmRadii } from "./humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "./humanWeaponGirthLegRadii";

/**
 * A striking limb's three tapered capsules as prepared weapons, each on its own
 * bone: an arm's upper arm, forearm and fist, its axis ending one forearm
 * radius behind the knuckles, or a leg's thigh, shin and foot, to the ball.
 * Parameter body: The body.
 * Parameter limb: The limb.
 * Parameter start: The action second the weapon becomes live.
 * Parameter end: The action second it stops striking.
 * Returns: The weapons, outward.
 */
export function humanWeaponSegments(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedWeapon[] {
  function segment(
    name: string,
    bone: AutoMovieHumanoidBone,
    tail: IAutoMovieVector3,
    [radius, tailRadius]: HumanWeaponGirthGirthRadii,
  ): IAutoMovieMotionHumanPreparedWeapon {
    return {
      id: `${limb}.${name}`,
      bone,
      tip: { x: 0, y: 0, z: 0 },
      tail,
      radius,
      ...(tailRadius === radius ? {} : { tailRadius }),
      start: start,
      end: end,
      speed: Infinity,
    };
  }
  function arm(
    upper: AutoMovieHumanoidBone,
    lower: AutoMovieHumanoidBone,
    hand: AutoMovieHumanoidBone,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPreparedWeapon[] {
    const [above, below, last]: [
      HumanWeaponGirthGirthRadii,
      HumanWeaponGirthGirthRadii,
      HumanWeaponGirthGirthRadii,
    ] = humanWeaponGirthArmRadii(body);
    return [
      segment("upperArm", upper, rest(body, lower), above),
      segment("forearm", lower, rest(body, hand), below),
      segment("fist", hand, fist(body, side), last),
    ];
  }
  function leg(
    upper: AutoMovieHumanoidBone,
    lower: AutoMovieHumanoidBone,
    foot: AutoMovieHumanoidBone,
    ball: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedWeapon[] {
    const [above, below, last]: [
      HumanWeaponGirthGirthRadii,
      HumanWeaponGirthGirthRadii,
      HumanWeaponGirthGirthRadii,
    ] = humanWeaponGirthLegRadii(body);
    return [
      segment("thigh", upper, rest(body, lower), above),
      segment("shin", lower, rest(body, foot), below),
      segment("foot", foot, ball, last),
    ];
  }
  switch (limb) {
    case "leftArm":
      return arm("leftUpperArm", "leftLowerArm", "leftHand", "left");
    case "rightArm":
      return arm("rightUpperArm", "rightLowerArm", "rightHand", "right");
    case "leftLeg":
      return leg(
        "leftUpperLeg",
        "leftLowerLeg",
        "leftFoot",
        body.surfaces.sockets.ballLeft.point,
      );
    case "rightLeg":
      return leg(
        "rightUpperLeg",
        "rightLowerLeg",
        "rightFoot",
        body.surfaces.sockets.ballRight.point,
      );
  }
}

/**
 * Where a bone rests in its parent's frame.
 */
function rest(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return body.bones[AutoMovieEngineBoneIndex[bone]]!.rest.translation;
}

/**
 * A fist's axis end in the hand's frame: one forearm radius behind the knuckles.
 */
function fist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const reach: IAutoMovieVector3 =
    side === "left"
      ? body.surfaces.sockets.fistLeft.point
      : body.surfaces.sockets.fistRight.point;
  const length: number = AutoMovieEngineVector3.length(reach);
  return AutoMovieEngineVector3.scale(
    reach,
    Math.max(0, length - body.measure.forearmRadius) / Math.max(1e-9, length),
  );
}
