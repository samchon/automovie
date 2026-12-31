import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import type { StrayingReader } from "./StrayingReader";
import { samePlacedParts } from "./samePlacedParts";

/**
 * What a check from `from` to `end` can take over from an earlier one: its
 * start with its outcomes when the span is the same, its start alone when only
 * the drawn second differs, or nothing.
 *
 * A repeated second is a redraw of a scene that the host may have edited, so its parts
 * must stand where they stood. A scene with other parts is read again. That the start and the
 * instants between are still the same rests on the host, whose film moves alike while it is
 * mounted. The caller drops the pairs of each part that `isHeldPartChanged` names.
 *
 * @param strays The straying that the present check goes by.
 */
export function admitHeldMotionStart(
  held: IHeldMotionStart,
  from: number,
  end: ICollisionMotionInstant,
  strays: StrayingReader,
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
    ? { ...held, end, strays }
    : { instant: held.instant, end, strays, outcomes: new Map(), open: new Map() };
}
