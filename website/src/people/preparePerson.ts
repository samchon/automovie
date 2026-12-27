import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieDressing,
  IAutoMovieErrorBase,
  IAutoMovieGarmentMeasurements,
  IAutoMovieGeneratorInputs,
  IAutoMovieHumanParameters,
  IAutoMovieHumanUnderwear,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

/** Edge of a skin image, pixels. A figure fills at most some thousand pixels of a page. */
const IMAGE: number = 2048;

/** Plain underwear for either sex, so that the build of the body shows. */
const UNDERWEAR: Readonly<Record<"female" | "male", IAutoMovieHumanUnderwear>> = {
  female: { top: "bra", bottom: "boxerBriefs", color: "#526279" },
  male: { top: "none", bottom: "boxerBriefs", color: "#526279" },
};

/**
 * How high the waistband of the men's shorts stands above the hips, of the height below them.
 * The coverage check still decides whether the cut fits each wearer.
 */
const MEN_RISE: number = 0.2;

/** A soft jersey. Its stiffness is an author's choice and no measured cloth. */
const JERSEY: Pick<IAutoMovieDressing.ILayer, "fabric" | "clearance" | "stretch"> = {
  fabric: {
    id: "jersey", density: 0.2, thickness: 0.001,
    warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0,
  },
  clearance: 0.0008,
  stretch: 0.5,
};

/**
 * Build one adult in plain underwear as a single model.
 *
 * @returns The model, or `null` with the reasons when a part of the person or
 *   the fit of the underwear failed. The page offers only a whole person.
 */
export function preparePerson({ id, massKg, sex, parameters }: {
  readonly id: string;
  readonly massKg: number;
  readonly sex: "female" | "male";
  readonly parameters: IAutoMovieHumanParameters;
}): { readonly errors: readonly IAutoMovieErrorBase[] } & (
  | { readonly value: IAutoMovieModel; readonly failed?: never }
  | { readonly value: null; readonly failed: {
    readonly stage: "skin" | "garmentMeasurements" | "scene" | "appearance";
    readonly measurement?: IAutoMovieGarmentMeasurements;
  } }
) {
  const errors: IAutoMovieErrorBase[] = [];
  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T | null {
    if (result.warnings) errors.push(...result.warnings);
    if (result.success) return result.value;
    errors.push(...result.errors);
    return null;
  }
  const compiler = new AutoMovieCompiler();
  try {
    const skin: IAutoMovieGeneratorInputs["skin"] = {
      type: "skin", id, detail: "draw",
      human: { type: "human", id, massKg, parameters },
    };
    take(compiler.replace([skin]));
    if (errors.some(({ severity }) => severity === "error")) return { value: null, errors, failed: { stage: "skin" } };
    const wearer: IAutoMovieDressing["wearer"] = { type: "reference", target: "skin", id };
    const taken = take(compiler.model.product(
      { type: "dressing", id: "measured", wearer, layers: [] }, { type: "garmentMeasurements" },
    ));
    if (taken === null) return { value: null, errors, failed: { stage: "garmentMeasurements" } };
    const dressing: IAutoMovieDressing = {
      type: "dressing", id: "underwear", wearer,
      ...AutoMovieArchetypeUnderwear.draft(undefined, {
        fit: "close",
        ...(sex === "male" && { cut: { boxerBriefs: { rise: MEN_RISE } } }),
        measures: { ...taken.measures, waistToUnderbust: "block" },
        support: { ...JERSEY, at: taken.waist },
        segments: 8, allowance: 0, spacing: 0.02,
      }, UNDERWEAR[sex]),
    };
    const dressed = take(compiler.model.product(dressing, { type: "scene" }));
    if (dressed === null) return { value: null, errors, failed: { stage: "scene", measurement: taken } };
    const appearance = take(compiler.model.product(skin, { type: "appearance", size: IMAGE }));
    if (appearance === null) return { value: null, errors, failed: { stage: "appearance", measurement: taken } };
    // A dressing includes the entire rigged wearer. Only the declared cloth
    // belongs beside the appearance, which supplies its own body and materials.
    const cloth = dressing.layers.map(({ id: layer }) => {
      const part = dressed.parts.find(({ id }) => id === AutoMovieGeometryGarment.namePart(layer));
      if (!part) throw new Error(`${id} is missing the fitted ${layer}.`);
      return part;
    });
    const { model } = appearance;
    return {
      value: { ...model, parts: [...model.parts, ...cloth] },
      errors,
    };
  } finally {
    compiler.close();
  }
}
