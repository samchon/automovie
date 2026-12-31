import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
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

import { finishPerson } from "./finishPerson";

/** Edge of a skin image, pixels. A figure fills at most some thousand pixels of a page. */
const IMAGE: number = 2048;

/** Plain underwear for either sex, so that the build of the body shows. */
const UNDERWEAR: Readonly<Record<"female" | "male", IAutoMovieHumanUnderwear>> = {
  female: { top: "bra", bottom: "boxerBriefs", color: "#526279" },
  male: { top: "none", bottom: "boxerBriefs", color: "#526279" },
};

/**
 * Raise the men's waistband a fifth of the thigh drop above the high hip.
 * Where the waist is wider than the hips, carry the waistband to the waist
 * so the front covers the lower abdomen.
 */
const MEN_RISE: number = 0.2;

/** A synthetic sports jersey with an estimated bending length of 10 mm. */
const JERSEY: Pick<IAutoMovieDressing.ILayer, "fabric" | "clearance" | "stretch"> = {
  fabric: {
    id: "jersey", density: 0.2, thickness: 0.001,
    warp: 80, weft: 40, shear: 5,
    // ESTIMATE: bending rigidity in N m from mass per area times gravity times length cubed.
    bending: 0.2 * 9.81 * (0.01 * 0.01 * 0.01), damping: 0,
    // ESTIMATE: retain the dimensionless contact coefficient of the capture knit.
    friction: 0.5,
  },
  clearance: 0.0008,
  stretch: 0.5,
};

interface IPersonInput {
  readonly id: string;
  readonly massKg: number;
  readonly sex: "female" | "male";
  readonly parameters: IAutoMovieHumanParameters;
}

type IPreparedPerson = { readonly errors: readonly IAutoMovieErrorBase[] } & (
  | { readonly value: IAutoMovieModel; readonly failed?: never }
  | { readonly value: null; readonly failed: {
    readonly stage: "skin" | "garmentMeasurements" | "scene" | "appearance";
    readonly measurement?: IAutoMovieGarmentMeasurements;
  } }
);

/** Build a cast member to completion during export. */
export function preparePerson(input: IPersonInput): IPreparedPerson {
  const stages = preparePersonStages(input);
  for (;;) {
    const step = stages.next();
    if (step.done) return step.value;
  }
}

/** The browser can retire a superseded compiler between synchronous SDK calls. */
export function* preparePersonStages(
  { id, massKg, sex, parameters }: IPersonInput,
  observe?: IAutoMovieCompilerExecution.Observe,
): Generator<void, IPreparedPerson> {
  const errors: IAutoMovieErrorBase[] = [];
  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T | null {
    if (result.warnings) errors.push(...result.warnings);
    if (result.success) return result.value;
    errors.push(...result.errors);
    return null;
  }
  const compiler = new AutoMovieCompiler({ observe });
  try {
    const skin: IAutoMovieGeneratorInputs["skin"] = {
      type: "skin", id, detail: "draw",
      human: { type: "human", id, massKg, parameters },
    };
    take(compiler.replace([skin]));
    if (errors.some(({ severity }) => severity === "error")) return { value: null, errors, failed: { stage: "skin" } };
    yield;
    const wearer: IAutoMovieDressing["wearer"] = { type: "reference", target: "skin", id };
    const taken = take(compiler.model.product(
      { type: "dressing", id: "measured", wearer, layers: [] }, { type: "garmentMeasurements" },
    ));
    if (taken === null) return { value: null, errors, failed: { stage: "garmentMeasurements" } };
    yield;
    const dressing: IAutoMovieDressing = {
      type: "dressing", id: "underwear", wearer,
      deviation: JERSEY.fabric.thickness / 4,
      ...AutoMovieArchetypeUnderwear.draft(undefined, {
        fit: "close",
        rings: { trunk: "trunk" },
        // Match the contraction of the sports jersey in the dressed capture.
        cut: {
          bra: AutoMovieArchetypeUnderwear.SPORTS_CUT.bra,
          boxerBriefs: {
            ...AutoMovieArchetypeUnderwear.SPORTS_CUT.boxerBriefs,
            ...(sex === "male" && {
              rise: taken.measures.waist > taken.measures.hips
                ? taken.measures.waistToHips / (taken.measures.waistToUpperLeg - taken.measures.waistToHips)
                : MEN_RISE,
            }),
          },
        },
        measures: { ...taken.measures, waistToUnderbust: "block" },
        support: { ...JERSEY, at: taken.waist },
        segments: 8, allowance: 0, spacing: 0.015,
      }, UNDERWEAR[sex]),
    };
    const scene = compiler.model.product(dressing, { type: "scene" });
    if (scene.success && scene.value !== null) yield;
    const finished = finishPerson(
      id, dressing.layers, scene,
      () => compiler.model.product({ target: "skin", id }, { type: "appearance", size: IMAGE }),
    );
    errors.push(...finished.errors);
    return "stage" in finished
      ? { value: null, errors, failed: { stage: finished.stage, measurement: taken } }
      : { value: finished.value, errors };
  } finally {
    compiler.close();
  }
}
