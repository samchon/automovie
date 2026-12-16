/** MPFB2 d9648f3, HumanService._parse_mhm_modifier_line and test/testdata/testchar.mhm. */
const MODIFIERS = [
  "macrodetails/Gender",
  "macrodetails/Age",
  "macrodetails-universal/Muscle",
  "macrodetails-universal/Weight",
  "macrodetails-proportions/BodyProportions",
  "macrodetails-height/Height",
] as const;

export interface IControl {
  modifier: (typeof MODIFIERS)[number];
  initial: number;
  error: number;
  value: number;
}

/** Keep the model's fixed order and reject unusable slider or validation data. */
export function mpfbControls(controls: readonly number[], errors: readonly number[]): IControl[] | null {
  if (controls.length !== MODIFIERS.length || errors.length !== MODIFIERS.length) return null;
  const rows: IControl[] = [];
  for (const [i, modifier] of MODIFIERS.entries()) {
    const value: number = controls[i]!;
    const error: number = errors[i]!;
    if (!(value >= 0 && value <= 1 && Number.isFinite(error) && error >= 0)) return null;
    rows.push({ modifier, initial: value, value, error });
  }
  return rows;
}

/** Importers initialize unlisted controls from their own defaults. */
export function mpfbDocument(rows: readonly IControl[]): string {
  return ["version v1.2.0", "name AutoMovie",
    ...rows.map(({ modifier, value }) => "modifier " + modifier + " " + value), ""].join("\n");
}
