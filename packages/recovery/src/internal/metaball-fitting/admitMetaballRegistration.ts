import type { IAutoMovieRecoveryRegistration } from "@automovie/interface";

import { nameRecoveryMembers } from "../operation-results/nameRecoveryMembers";
import type { IMetaballRegistration } from "./IMetaballRegistration";

/**
 * Snapshot the declared source registration without applying it again. Missing
 * and repeated names get stand-ins, which are the same for the same input, so a
 * source still matches the parts saved from it.
 */
export function admitMetaballRegistration(
  source: string,
  registration: IAutoMovieRecoveryRegistration,
  ids: string[],
): IMetaballRegistration {
  if (ids.length === 0)
    throw new RangeError("Expected at least one component.");
  const diagnostics: string[] = [];
  function name(value: string, role: "source" | "frame" | "pose"): string {
    if (value.trim() !== "") return value;
    diagnostics.push(
      `The ${role} has no name and is called "unnamed-${role}".`,
    );
    return `unnamed-${role}`;
  }
  const names: string[] = nameRecoveryMembers(ids, "part");
  for (const [index, id] of names.entries())
    if (id !== ids[index])
      diagnostics.push(`Component ${index} has no name of its own ("${ids[index]!}") and is called "${id}".`);
  return {
    source: name(source, "source"),
    ids: names,
    registration: {
      units: registration.units,
      handedness: registration.handedness,
      frame: name(registration.frame, "frame"),
      componentPolicy: registration.componentPolicy,
      evaluatedPose: name(registration.evaluatedPose, "pose"),
      sourceToRegistered: [...registration.sourceToRegistered],
      uncertainty: registration.uncertainty.slice(),
    },
    diagnostics,
  };
}
