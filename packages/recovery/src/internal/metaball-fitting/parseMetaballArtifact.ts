import type {
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieMetaball,
  IAutoMovieRecoveryRegistration,
} from "@automovie/interface";

import { admitMetaballPolicy } from "./admitMetaballPolicy";
import { admitMetaballRegistration } from "./admitMetaballRegistration";

/**
 * Decode the version-one JSON grammar before extracting any component.
 * Project only declared properties. Core admits the field domain on prepare.
 */
export function parseMetaballArtifact(json: string): Artifact {
  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function strings(value: unknown): value is string[] {
    return Array.isArray(value) &&
      value.every((s: unknown): boolean => typeof s === "string");
  }
  function numbers(value: unknown, length: number): boolean {
    return Array.isArray(value) && value.length === length &&
      value.every((n: unknown): boolean => typeof n === "number");
  }
  function registration(
    value: unknown,
  ): value is IAutoMovieRecoveryRegistration {
    return record(value) && value.units === "mm" && value.handedness === "right-handed" &&
      value.componentPolicy === "all-evaluated" && typeof value.frame === "string" &&
      typeof value.evaluatedPose === "string" && numbers(value.sourceToRegistered, 16) &&
      strings(value.uncertainty);
  }
  function fitPolicy(value: unknown): value is Artifact.IPolicy {
    return record(value) && typeof value.toleranceMm === "number" &&
      typeof value.maxElements === "number" && typeof value.maxIterations === "number" &&
      typeof value.maxSamples === "number" && typeof value.exactCoordinateAliases === "boolean" &&
      (value.sourceOrientationSign === 1 || value.sourceOrientationSign === -1);
  }
  function element(value: unknown): value is IAutoMovieMetaball.IBall {
    return record(value) && typeof value.id === "string" && numbers(value.center, 3) &&
      typeof value.radius === "number" && typeof value.strength === "number";
  }
  function reason(value: unknown): value is Artifact.Termination {
    return value === "tolerance" || value === "stagnation" || value === "element-limit" ||
      value === "iteration-limit" || value === "cancelled" || value === "invalid";
  }
  const data: unknown = JSON.parse(json);
  if (!record(data) || data.version !== 1 || data.units !== "m" ||
      typeof data.source !== "string" || !Array.isArray(data.parts))
    throw new RangeError("Expected a version-one metre artifact.");
  if (!registration(data.registration) || !fitPolicy(data.policy))
    throw new RangeError("Malformed registration or fit policy.");
  const policy: Artifact.IPolicy = admitMetaballPolicy(data.policy);
  const parts: Artifact.IPart[] = [];
  for (const part of data.parts) {
    if (!record(part) || typeof part.id !== "string")
      throw new RangeError("Expected a component ID.");
    const { id, field, iterations, coverage, termination, diagnostics, residual } = part;
    if (!reason(termination) || typeof iterations !== "number" || !Number.isSafeInteger(iterations) ||
        iterations < 0 || iterations > policy.maxIterations ||
        typeof coverage !== "number" || coverage < 0 || coverage > 1 ||
        !strings(diagnostics) || (residual !== null &&
          typeof residual !== "number") ||
        (termination === "tolerance" && coverage !== 1) ||
        (termination === "invalid" && field !== null) ||
        (field === null
          ? residual !== null || coverage !== 0 || !["invalid", "cancelled"].includes(termination)
          : residual === null || residual < 0))
      throw new RangeError("Malformed fit diagnostics for " + id);
    let model: IAutoMovieMetaball | null = null;
    if (field !== null) {
      if (
        !record(field) ||
        field.version !== 1 ||
        !Array.isArray(field.balls) ||
        !field.balls.length
      )
        throw new RangeError("Invalid kernel version or empty field for " + id);
      const ids: Set<string> = new Set();
      model = { version: 1, balls: [] };
      for (const ball of field.balls) {
        if (!element(ball) || !ball.id.trim() || ids.has(ball.id) ||
            ball.radius <= 0 || ball.strength <= 0)
          throw new RangeError("Invalid or duplicate element in " + id);
        ids.add(ball.id);
        model.balls.push({
          id: ball.id,
          center: ball.center,
          radius: ball.radius,
          strength: ball.strength,
        });
      }
    }
    parts.push({
      id,
      field: model,
      iterations,
      coverage,
      termination,
      diagnostics,
      residual,
    });
  }
  return {
    version: 1,
    units: "m",
    source: data.source,
    policy,
    parts,
    registration: admitMetaballRegistration(
      data.source,
      data.registration,
      parts.map((part: Artifact.IPart): string => part.id),
    ),
  };
}
