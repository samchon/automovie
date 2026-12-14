import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { sameInputsJoints } from "../../locomotion/stationary-seat-admission/sameInputsJoints";
import { sameInputsList } from "../../locomotion/stationary-seat-admission/sameInputsList";
import { sameInputsRigid } from "../../locomotion/stationary-seat-admission/sameInputsRigid";
import { sameInputsVector } from "../../locomotion/stationary-seat-admission/sameInputsVector";
import { SIDES } from "../../reference-frames/SIDES";
import type { IMountAdmission } from "./IMountAdmission";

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
    !sameInputsJoints(preferred.joints, frame.joints) ||
    previous.subject !== support.subject ||
    !sameInputsRigid(previous.frame, support.frame) ||
    !sameInputsRigid(previous.seat.frame, support.seat.frame) ||
    previous.seat.deck.id !== support.seat.deck.id ||
    !sameInputsVector(previous.domain.point, support.domain.point) ||
    !sameInputsList(previous.domain.range, support.domain.range, Object.is)
  ) return false;
  for (const side of SIDES) {
    const a: typeof previous.treads.left = previous.treads[side];
    const b: typeof support.treads.left = support.treads[side];
    if (!sameInputsRigid(a.frame, b.frame) ||
      a.affordance.id !== b.affordance.id ||
      !Object.is(a.affordance.width, b.affordance.width) ||
      !Object.is(a.affordance.depth, b.affordance.depth)) return false;
  }
  // The deck is one of these shapes. A hull's faces derive from its points.
  return sameInputsList(previous.shapes, support.shapes, sameSolid);

  function sameSolid(a: IAutoMoviePhysicalShape, b: IAutoMoviePhysicalShape): boolean {
    if (a.id !== b.id || a.material !== b.material ||
      !sameInputsRigid(a.transform, b.transform)) return false;
    switch (a.kind) {
      case "box":
        return b.kind === "box" && sameInputsVector(a.halfExtents, b.halfExtents);
      case "capsule":
        return b.kind === "capsule" && Object.is(a.radius, b.radius) &&
          Object.is(a.halfLength, b.halfLength);
      case "sphere":
        return b.kind === "sphere" && Object.is(a.radius, b.radius);
      case "hull":
        return b.kind === "hull" && sameInputsList(a.points, b.points, sameInputsVector);
    }
  }
}
