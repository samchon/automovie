import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IHeldMotionStart } from "./IHeldMotionStart";

/**
 * Whether placing the first instant again would read what `held` holds.
 *
 * A repeated second is a redraw of a scene that the host may have edited, so it reads
 * again. So does a check whose parts or remaining work differ.
 */
export function admitHeldMotionStart(
  held: IHeldMotionStart,
  from: number,
  end: ICollisionMotionInstant,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
): boolean {
  if (held.instant.seconds !== from || held.to === end.seconds || held.parts.size !== end.layers.size) return false;
  for (const [id, { collected }] of end.layers) {
    const parts: readonly string[] | undefined = held.parts.get(id);
    if (parts?.length !== collected.parts.length || collected.parts.some((part, i): boolean => part.id !== parts[i]))
      return false;
  }
  return samePlainValue(held.before, budget);
}
