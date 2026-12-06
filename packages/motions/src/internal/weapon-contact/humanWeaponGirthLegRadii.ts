import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";
import type {
  IHumanWeaponGirthLegRadiiBody,
} from "./IHumanWeaponGirthLegRadiiBody";
import {
  FOOT_RADIUS_SHARE,
} from "./human-weapon-girth-leg-radii/FOOT_RADIUS_SHARE";

/**
 * A shown leg's girths at its joints, metres, as its tapered capsules' radii:
 * the thigh narrows from its own radius at the hip to the shank's at the
 * knee, where the shown thigh meets the shank, and the shank from there to
 * the foot capsule's radius at the ankle (half the foot's depth,
 * `FOOT_RADIUS_SHARE`), which the foot keeps to the ball.
 * Parameter body: The leg's body.
 * Returns: The thigh's, the shank's and the foot's end radii.
 */
export function humanWeaponGirthLegRadii(
  body: IHumanWeaponGirthLegRadiiBody,
): [HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii] {
  const m: IHumanWeaponGirthLegRadiiBody["measure"] = body.measure;
  const foot: number = FOOT_RADIUS_SHARE * m.ankleHeight;
  return [
    [m.thighRadius, m.shankRadius],
    [m.shankRadius, foot],
    [foot, foot],
  ];
}
