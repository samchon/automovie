import { sameInputsJoints } from "../../locomotion/stationary-seat-admission/sameInputsJoints";
import { sameInputsVector } from "../../locomotion/stationary-seat-admission/sameInputsVector";
import type { IMountAdmission } from "./IMountAdmission";
import { sameMountMaterial } from "./sameMountMaterial";

/** Compare the displayed material after the current action has hung both irons. */
export function sameMountInputs(
  earlier: IMountAdmission,
  body: IMountAdmission["body"],
  frame: IMountAdmission["preferred"],
  support: IMountAdmission["support"],
): boolean {
  const { preferred, support: previous }: IMountAdmission = earlier;
  if (
    earlier.body !== body ||
    !sameInputsVector(preferred.root, frame.root) ||
    !Object.is(preferred.yaw, frame.yaw) ||
    !Object.is(preferred.pitch, frame.pitch) ||
    !Object.is(preferred.roll, frame.roll) ||
    !sameInputsJoints(preferred.joints, frame.joints)
  ) return false;
  return sameMountMaterial(previous, support);
}
