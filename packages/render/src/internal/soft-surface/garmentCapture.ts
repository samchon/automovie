import type {
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieMaterial,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import type { IDrawFault } from "../draw-faults/IDrawFault";
import type { IClothFrames } from "./IClothFrames";

/**
 * Read the garments of one outfit from their histories.
 *
 * Every garment with cloth at a second is drawn. One without it is left out, and of
 * two with one name the first is drawn. The faults name these, and a finish whose
 * values had to be brought into their range from 0 to 1.
 */
export function garmentCapture(
  layers: readonly IAutoMovieGarmentLayer[],
): (t: number) => IClothFrames {
  const lasting: IDrawFault[] = [];
  const bound: Map<string, { readonly history: IAutoMovieGarmentHistory; readonly material: IAutoMovieMaterial }> = new Map();
  for (const { history, finish } of layers) {
    const { subject }: IAutoMovieGarmentHistory = history;
    if (bound.has(subject)) {
      lasting.push({
        code: "garment-doubled",
        about: subject,
        message: `Two garments have the name "${subject}". The first one is drawn.`,
      });
      continue;
    }
    if (history.material !== finish.id) lasting.push({
      code: "garment-material", about: subject, category: "warning",
      message: `The garment "${subject}" is drawn in the finish "${finish.id}", and its cloth moves as "${history.material}".`,
    });
    const { r, g, b, a }: IAutoMovieMaterial["baseColor"] = finish.baseColor;
    const asked: readonly number[] = [
      r,
      g,
      b,
      a ?? 1,
      finish.opacity ?? a ?? 1,
      finish.metallic,
      finish.roughness,
    ];
    const within: readonly number[] = asked.map(
      (value: number): number => (value > 0 ? Math.min(1, value) : 0),
    );
    const changed: boolean = asked.some(
      (value: number, i: number): boolean => value !== within[i],
    );
    if (changed) lasting.push({
      code: "garment-finish", about: subject,
      message: `The finish "${finish.id}" of the garment "${subject}" is drawn with its colour, opacity, metal and roughness brought into the range from 0 to 1.`,
    });
    bound.set(subject, {
      history,
      material: {
        // The inside of a hem or a cuff shows too.
        name: null, emissive: null, baseColorTexture: null, doubleSided: true,
        ...finish,
        baseColor: changed
          ? { r: within[0]!, g: within[1]!, b: within[2]!, a: a === null ? null : within[3]!, hex: null }
          : { ...finish.baseColor },
        opacity: within[4]!, metallic: within[5]!, roughness: within[6]!,
      },
    });
  }
  return (t: number): IClothFrames => {
    const frames: IAutoMovieRenderSoftPropFrame[] = [];
    const faults: IDrawFault[] = [...lasting];
    for (const [subject, { history, material }] of bound) {
      const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
      if (frame === null) {
        faults.push({
          code: "garment-undrawn",
          about: subject,
          message: `The garment "${subject}" is not drawn, because it has no cloth at ${t} s.`,
        });
        continue;
      }
      if (frame.time !== t || frame.surface.domain !== subject) faults.push({
        code: "garment-other", about: subject,
        message: `The garment "${subject}" is drawn by the cloth "${frame.surface.domain}" at ${frame.time} s instead of its own at ${t} s.`,
      });
      frames.push({
        subject,
        surface: frame.surface,
        status: "derived",
        material,
      });
    }
    return { frames, faults };
  };
}
