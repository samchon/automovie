import type {
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryRegistration,
} from "../contracts";

import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import type { IMetaballRegistration } from "./IMetaballRegistration";
import { admitMetaballPolicy } from "./admitMetaballPolicy";
import { admitMetaballRegistration } from "./admitMetaballRegistration";
import { parseMetaballPart } from "./parseMetaballPart";

/**
 * Decode the version-one JSON grammar before extracting any component.
 * Project only declared properties. Core admits the field domain on prepare. A
 * document of another version, registration or policy cannot be read; a
 * malformed part only loses what is wrong with it. Lines about missing names and
 * replaced limits go to the given list. A registration that states its unit by
 * the word "mm", as saved before it held a length, is read as millimetres.
 */
export function parseMetaballArtifact(
  json: string,
  diagnostics: string[],
): IAutoMovieRecoveryMetaball {
  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function registration(
    value: unknown,
  ): value is IAutoMovieRecoveryRegistration {
    return record(value) && typeof value.metresPerUnit === "number" && value.handedness === "right-handed" &&
      value.componentPolicy === "all-evaluated" && typeof value.frame === "string" &&
      typeof value.evaluatedPose === "string" &&
      Array.isArray(value.sourceToRegistered) && value.sourceToRegistered.length === 16 &&
      value.sourceToRegistered.every((n: unknown): boolean => typeof n === "number") &&
      Array.isArray(value.uncertainty) &&
      value.uncertainty.every((s: unknown): boolean => typeof s === "string");
  }
  function fitPolicy(value: unknown): value is IAutoMovieRecoveryMetaball.IPolicy {
    return record(value) && typeof value.toleranceMm === "number" &&
      typeof value.maxElements === "number" && typeof value.maxIterations === "number" &&
      typeof value.maxSamples === "number" &&
      (value.hardness === undefined ||
        typeof value.hardness === "number") && typeof value.exactCoordinateAliases === "boolean" &&
      (value.sourceOrientationSign === 1 || value.sourceOrientationSign === -1);
  }
  const data: unknown = JSON.parse(json);
  if (!record(data) || data.version !== 1 || data.units !== "m" ||
      typeof data.source !== "string" || !Array.isArray(data.parts))
    throw new RangeError("Expected a version-one metre artifact.");
  const saved: unknown = data.registration;
  const registered: unknown =
    record(saved) && saved.metresPerUnit === undefined && saved.units === "mm"
      ? { ...saved, metresPerUnit: METRES_PER_MILLIMETRE }
      : saved;
  if (!registration(registered) || !fitPolicy(data.policy))
    throw new RangeError("Malformed registration or fit policy.");
  const policy: IAutoMovieRecoveryMetaball.IPolicy = admitMetaballPolicy(
    data.policy,
    diagnostics,
  );
  const parts: IAutoMovieRecoveryMetaball.IPart[] = data.parts.map(
    (part: unknown): IAutoMovieRecoveryMetaball.IPart =>
      parseMetaballPart(part, policy.maxIterations),
  );
  const named: IMetaballRegistration = admitMetaballRegistration(
    data.source,
    registered,
    parts.map((part: IAutoMovieRecoveryMetaball.IPart): string => part.id),
  );
  diagnostics.push(...named.diagnostics);
  return {
    version: 1,
    units: "m",
    source: named.source,
    policy,
    parts: parts.map(
      (part: IAutoMovieRecoveryMetaball.IPart, index: number): IAutoMovieRecoveryMetaball.IPart => ({
        ...part,
        id: named.ids[index]!,
      }),
    ),
    registration: named.registration,
  };
}
