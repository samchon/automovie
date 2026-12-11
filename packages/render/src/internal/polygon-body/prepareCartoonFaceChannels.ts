import type { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";

import type { ICartoonFaceChannels } from "./ICartoonFaceChannels";

/** Expand the cue's sided intensities into its bilaterally neutral defaults. */
export function prepareCartoonFaceChannels(cue?: AutoMovieRenderHumanCartoon.IFaceCue): ICartoonFaceChannels {
  const values: Map<AutoMovieRenderHumanCartoon.ActionUnit, [number | undefined, number | undefined]> = new Map();
  function admit(unit: AutoMovieRenderHumanCartoon.ActionUnit, side: AutoMovieRenderHumanCartoon.IUnitIntensity["side"], intensity: number): void {
    if (!(intensity >= 0 && intensity <= 1)) throw new RangeError("Cartoon AU intensity must be in [0, 1]");
    const pair: [number | undefined, number | undefined] = values.get(unit) ?? [undefined, undefined];
    if (side !== "right") {
      if (pair[0] !== undefined) throw new Error(`Cartoon cue repeats ${unit} on the left`);
      pair[0] = intensity;
    }
    if (side !== "left") {
      if (pair[1] !== undefined) throw new Error(`Cartoon cue repeats ${unit} on the right`);
      pair[1] = intensity;
    }
    values.set(unit, pair);
  }
  for (const { unit, side, intensity } of cue?.units ?? [])
    admit(unit, side, intensity);
  for (const [name, intensity] of Object.entries(cue?.lips ?? {})) {
    if (intensity === undefined) continue;
    const unit: AutoMovieRenderHumanCartoon.ActionUnit = name as keyof NonNullable<AutoMovieRenderHumanCartoon.IFaceCue["lips"]>;
    if (typeof intensity === "number") admit(unit, "both", intensity);
    else {
      admit(unit, "left", intensity.left);
      admit(unit, "right", intensity.right);
    }
  }
  const units: Map<AutoMovieRenderHumanCartoon.ActionUnit, readonly [number, number]> = new Map();
  for (const [unit, [left, right]] of values) units.set(unit, [left ?? 0, right ?? 0]);
  const jaw: ICartoonFaceChannels["jaw"] = {
    opening: cue?.jaw?.opening ?? 0,
    protrusion: cue?.jaw?.protrusion ?? 0,
    lateralExcursion: cue?.jaw?.lateralExcursion ?? 0,
  };
  if (!Object.values(jaw).every(Number.isFinite))
    throw new RangeError("Cartoon jaw displacements must be finite");
  return { units, jaw };
}
