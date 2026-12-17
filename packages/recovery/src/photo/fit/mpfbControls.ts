import { PHOTO_MPFB_MODIFIERS } from "../../internal/human-photo/PHOTO_MPFB_MODIFIERS";
import type { IControl } from "./IControl";

/** Keep the model's fixed order and reject unusable slider or validation data. */
export function mpfbControls(
  controls: readonly number[],
  errors: readonly number[],
): IControl[] | null {
  if (
    controls.length !== PHOTO_MPFB_MODIFIERS.length ||
    errors.length !== PHOTO_MPFB_MODIFIERS.length
  )
    return null;
  const rows: IControl[] = [];
  for (const [i, modifier] of PHOTO_MPFB_MODIFIERS.entries()) {
    const value: number = controls[i]!;
    const error: number = errors[i]!;
    if (!(value >= 0 &&
      value <= 1 &&
      Number.isFinite(error) &&
      error >= 0))
      return null;
    rows.push({ modifier, initial: value, value, error });
  }
  return rows;
}
