import type {
  IAutoMovieMaterial,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import type { AutoMovieRenderSurface } from "../../film/AutoMovieRenderSurface";
import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";

/**
 * Read surfaces from their records.
 *
 * Every surface with a shape at a second is drawn. One without it is left out, and of
 * two with one name the first is drawn. The faults name these, and a finish whose
 * values had to be brought into their range from 0 to 1.
 */
export function captureSurfaceLayers(
  layers: readonly AutoMovieRenderSurface.ILayer[],
  tell: IAutoMovieRenderSurfaces.ITell,
): IAutoMovieRenderSurfaces.IRead {
  const bound: Map<string, IBoundLayer> = new Map();
  for (const { history, finish } of layers) {
    const { subject } = history;
    if (bound.has(subject)) {
      tell({
        code: "surface-doubled",
        about: subject,
        message: `Two surfaces have the name "${subject}". The first one is drawn.`,
      });
      continue;
    }
    if (history.material !== finish.id) tell({
      code: "surface-material", about: subject, category: "warning",
      message: `The surface "${subject}" is drawn in the finish "${finish.id}", and it moves as "${history.material}".`,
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
    if (changed) tell({
      code: "surface-finish", about: subject,
      message: `The finish "${finish.id}" of the surface "${subject}" is drawn with its colour, opacity, metal and roughness brought into the range from 0 to 1.`,
    });
    bound.set(subject, {
      history,
      material: {
        // The other side of a sail, or the inside of a hem, shows too.
        name: null, emissive: null, baseColorTexture: null, doubleSided: true,
        ...finish,
        baseColor: changed
          ? { r: within[0]!, g: within[1]!, b: within[2]!, a: a === null ? null : within[3]!, hex: null }
          : { ...finish.baseColor },
        opacity: within[4]!, metallic: within[5]!, roughness: within[6]!,
      },
    });
  }
  return (t, lack): readonly IAutoMovieRenderSoftPropFrame[] => {
    const frames: IAutoMovieRenderSoftPropFrame[] = [];
    for (const [subject, { history, material }] of bound) {
      const frame: ReturnType<IBoundLayer["history"]["sample"]> = history.sample(
        t,
      );
      if (frame === null) {
        lack({
          code: "surface-undrawn",
          about: subject,
          message: `The surface "${subject}" is not drawn, because nothing is recorded of it at ${t} s.`,
        });
        continue;
      }
      if (frame.time !== t || frame.surface.domain !== subject) lack({
        code: "surface-other", about: subject,
        message: `The surface "${subject}" is drawn by "${frame.surface.domain}" at ${frame.time} s instead of itself at ${t} s.`,
      });
      frames.push({
        subject,
        surface: frame.surface,
        status: "derived",
        material,
      });
    }
    return frames;
  };
}

/** One layer with the material it is drawn in. */
interface IBoundLayer {
  readonly history: AutoMovieRenderSurface.ILayer["history"];
  readonly material: IAutoMovieMaterial;
}
