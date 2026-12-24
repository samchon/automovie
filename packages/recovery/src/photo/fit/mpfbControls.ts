import { PHOTO_MPFB_MODIFIERS } from "../../internal/human-photo/PHOTO_MPFB_MODIFIERS";
import type { IControl } from "./IControl";

/**
 * Pair estimated controls with the sliders that take them, and reject unusable
 * slider or validation data.
 *
 * @param modifiers The sliders in control order, such as the `names` of an
 * estimate. The packaged body document's sliders are taken unless given.
 */
export function mpfbControls(
  controls: readonly number[],
  errors: readonly number[],
  modifiers: readonly string[] = PHOTO_MPFB_MODIFIERS,
): IControl[] | null {
  if (
    controls.length !== modifiers.length ||
    errors.length !== modifiers.length
  )
    return null;
  const rows: IControl[] = [];
  for (const [i, modifier] of modifiers.entries()) {
    const value: number = controls[i]!;
    const error: number = errors[i]!;
    if (value < 0 || value > 1 || error < 0) return null;
    rows.push({ modifier, initial: value, value, error });
  }
  return rows;
}
