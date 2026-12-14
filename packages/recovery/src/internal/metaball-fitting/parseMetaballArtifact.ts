import type {
  IAutoMovieMetaball,
  IAutoMovieRecoveryMetaball as Artifact,
} from "@automovie/interface";

import { admitMetaballPolicy } from "./admitMetaballPolicy";
import { admitMetaballRegistration } from "./admitMetaballRegistration";

/**
 * Decode the version-one JSON grammar before extracting any component.
 * Project only declared properties. Core admits the field domain on prepare.
 */
export function parseMetaballArtifact(json: string): Artifact {
  const data: Artifact = JSON.parse(json);
  if (data.version !== 1 || data.units !== "m" || !Array.isArray(data.parts))
    throw new RangeError("Expected a version-one metre artifact.");
  const policy: Artifact.IPolicy = admitMetaballPolicy(data.policy);
  const artifact: Artifact = {
    version: 1, units: "m", source: data.source, policy, parts: [],
    registration: admitMetaballRegistration(data.source, data.registration, data.parts.map(p => p.id)),
  };
  const terminations: Artifact.Termination[] = [
    "tolerance", "stagnation", "element-limit", "iteration-limit", "cancelled", "invalid",
  ];
  for (const { id, field, iterations, coverage, termination, diagnostics, residual } of data.parts) {
    if (!terminations.includes(termination) || !Number.isSafeInteger(iterations) ||
        iterations < 0 || iterations > policy.maxIterations ||
        !Number.isFinite(coverage) || coverage < 0 || coverage > 1 ||
        !Array.isArray(diagnostics) || diagnostics.some(s => typeof s !== "string") ||
        (termination === "tolerance" && coverage !== 1) ||
        (termination === "invalid" && field !== null) ||
        (field === null
          ? residual !== null || coverage !== 0 || !["invalid", "cancelled"].includes(termination)
          : residual === null || !Number.isFinite(residual) || residual < 0))
      throw new RangeError("Malformed fit diagnostics for " + id);
    let model: IAutoMovieMetaball | null = null;
    if (field !== null) {
      if (field.version !== 1 || !Array.isArray(field.balls) || !field.balls.length)
        throw new RangeError("Invalid kernel version or empty field for " + id);
      const ids: Set<string> = new Set();
      model = { version: 1, balls: [] };
      for (const ball of field.balls) {
        if (!ball.id.trim() || ids.has(ball.id) || !Array.isArray(ball.center) ||
            ball.center.length !== 3 || !ball.center.every(Number.isFinite) ||
            !Number.isFinite(ball.radius) || ball.radius <= 0 ||
            !Number.isFinite(ball.strength) || ball.strength <= 0)
          throw new RangeError("Invalid or duplicate element in " + id);
        ids.add(ball.id);
        model.balls.push({ id: ball.id, center: ball.center,
          radius: ball.radius, strength: ball.strength });
      }
    }
    artifact.parts.push({ id, field: model, iterations, coverage, termination, diagnostics, residual });
  }
  return artifact;
}
