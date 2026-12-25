import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IRecoveryCaptureName } from "./IRecoveryCaptureName";
import { recoveryAdmissionFinding } from "./recoveryAdmissionFinding";

/**
 * Give a blank object or frame a stand-in name, so that its geometry can still
 * be published, and name what is missing.
 */
export function nameRecoveryCapture(
  objectId: string,
  frame: string,
  path: string,
): IRecoveryCaptureName {
  const findings: IAutoMovieRecoveryError.IAdmission[] = [];
  function name(
    value: string,
    field: "objectId" | "frame",
    standIn: string,
  ): string {
    if (value.trim() !== "") return value;
    findings.push(recoveryAdmissionFinding(
      `${path}.${field}`,
      value,
      "The name of the captured object and of its metric frame.",
      `invalid-capture: named object and metric frame required; the result carries "${standIn}"`,
      "Name the object and the frame in which its cameras were measured.",
    ));
    return standIn;
  }
  return {
    objectId: name(objectId, "objectId", "unnamed-object"),
    frame: name(frame, "frame", "unnamed-frame"),
    findings,
  };
}
