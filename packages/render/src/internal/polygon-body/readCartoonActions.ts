import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { CARTOON_ACTION_UNIT_SET } from "./CARTOON_ACTION_UNIT_SET";
import type { ICartoonActions } from "./ICartoonActions";

/**
 * Admit an expression's sided actions and list what the cartoon cannot draw.
 *
 * @throws {Error} On an intensity outside [0, 1] or a repeated action and side.
 */
export function readCartoonActions(
  expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
): ICartoonActions {
  const intensities: Map<string, [number | null, number | null]> = new Map();
  const unsupported: string[] = [];
  function set(unit: string, side: 0 | 1, value: number): void {
    if (value < 0 || value > 1)
      throw new Error("Cartoon AU intensity must be in [0, 1]");
    let pair: [number | null, number | null] | undefined =
      intensities.get(unit);
    if (pair === undefined) {
      pair = [null, null];
      intensities.set(unit, pair);
    }
    if (pair[side] !== null)
      throw new Error("Cartoon expression repeats an action unit and side");
    pair[side] = value;
    if (
      value !== 0 &&
      !CARTOON_ACTION_UNIT_SET.has(unit) &&
      !unsupported.includes(unit)
    )
      unsupported.push(unit);
  }
  for (const action of expression?.units ?? []) {
    if (action.side === "both" || action.side === "left")
      set(action.unit, 0, action.intensity);
    if (action.side === "both" || action.side === "right")
      set(action.unit, 1, action.intensity);
  }
  for (const [unit, value] of Object.entries(expression?.mouth?.lips ?? {})) {
    if (value === undefined) continue;
    set(unit, 0, typeof value === "number" ? value : value.left);
    set(unit, 1, typeof value === "number" ? value : value.right);
  }
  if (expression?.mouth?.tongue !== undefined) unsupported.push("mouth.tongue");
  if (expression?.mouth?.visemes !== undefined)
    unsupported.push("mouth.visemes");
  return { intensities, unsupported };
}
