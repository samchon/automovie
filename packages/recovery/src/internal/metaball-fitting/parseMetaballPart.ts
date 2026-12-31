import type {
  IAutoMovieMetaball,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";

/**
 * Decode one saved part. Its field is read independently of its fit record, so
 * that a wrong record does not cost the shape. What cannot be read is left out
 * and named in the diagnostics.
 */
export function parseMetaballPart(
  part: unknown,
  maxIterations: number,
): IAutoMovieRecoveryMetaball.IPart {
  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function element(value: unknown): value is IAutoMovieMetaball.IBall {
    return record(value) && typeof value.id === "string" && value.id.trim() !== "" &&
      Array.isArray(value.center) && value.center.length === 3 &&
      value.center.every((x: unknown): boolean => typeof x === "number") &&
      typeof value.radius === "number" && value.radius > 0 &&
      typeof value.strength === "number" && value.strength > 0;
  }
  function reason(value: unknown): value is IAutoMovieRecoveryMetaball.Termination {
    return value === "tolerance" || value === "stagnation" || value === "element-limit" ||
      value === "iteration-limit" || value === "cancelled" || value === "invalid";
  }
  const data: Record<string, unknown> = record(part) ? part : {};
  const id: string = typeof data.id === "string" ? data.id : "";
  const saved: unknown = data.field;
  const diagnostics: string[] = [];
  let field: IAutoMovieMetaball | null = null;
  if (record(saved) && saved.version === 1 && Array.isArray(saved.balls)) {
    const balls: Map<string, IAutoMovieMetaball.IBall> = new Map();
    for (const ball of saved.balls)
      if (element(ball) && !balls.has(ball.id))
        balls.set(ball.id, {
          id: ball.id,
          center: ball.center,
          radius: ball.radius,
          strength: ball.strength,
        });
    const omitted: number = saved.balls.length - balls.size;
    if (balls.size > 0) field = { version: 1, balls: [...balls.values()] };
    if (omitted > 0)
      diagnostics.push(`Malformed or repeated elements left out: ${omitted} of ${saved.balls.length}.`);
  }
  if (field === null && saved !== null)
    diagnostics.push("The saved field has another kernel version or no usable element.");
  const { iterations, coverage, termination, residual } = data;
  if (
    reason(termination) &&
    typeof iterations === "number" && iterations % 1 === 0 &&
    iterations >= 0 && iterations <= maxIterations &&
    typeof coverage === "number" && coverage >= 0 && coverage <= 1 &&
    Array.isArray(data.diagnostics) &&
    data.diagnostics.every((s: unknown): s is string => typeof s === "string") &&
    (residual === null || typeof residual === "number") &&
    (termination !== "tolerance" || coverage === 1) &&
    (termination !== "invalid" || field === null) &&
    (field === null
      ? residual === null && coverage === 0 && (termination === "invalid" || termination === "cancelled")
      : residual !== null && residual >= 0)
  )
    return {
      id,
      field,
      iterations,
      coverage,
      termination,
      diagnostics: [...data.diagnostics, ...diagnostics],
      residual,
    };
  return {
    id,
    field,
    iterations: 0,
    coverage: 0,
    termination: "invalid",
    diagnostics: ["Malformed fit record.", ...diagnostics],
    residual: null,
  };
}
