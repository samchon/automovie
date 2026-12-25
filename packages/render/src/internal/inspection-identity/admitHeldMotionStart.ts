import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import { samePlacedParts } from "./samePlacedParts";

/**
 * What a check from `from` to `end` can take over from an earlier one: its
 * start with its outcomes when the span is the same, its start alone when only
 * the drawn second differs, or nothing.
 *
 * A repeated second is a redraw of a scene that the host may have edited, so its parts
 * must stand where they stood. A scene with other parts is read again.
 */
export function admitHeldMotionStart(
  held: IHeldMotionStart,
  from: number,
  end: ICollisionMotionInstant,
): IHeldMotionStart | null {
  if (held.instant.seconds !== from || held.end.layers.size !== end.layers.size)
    return null;
  const repeated: boolean = held.end.seconds === end.seconds;
  for (const [id, { collected }] of end.layers) {
    const parts = held.end.layers.get(id)?.collected.parts;
    const same: boolean = repeated
      ? samePlacedParts(parts, collected.parts)
      : parts?.length === collected.parts.length &&
        collected.parts.every((part, i): boolean => part.id === parts[i]!.id);
    if (!same) return null;
  }
  return repeated
    ? { ...held, end }
    : { instant: held.instant, end, outcomes: new Map(), open: new Map() };
}
