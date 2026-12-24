import type { AutoMovieExport } from "@automovie/exchange";
import type {
  AutoMovieExportFeature,
  IAutoMovieExportModel,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { exportSource } from "./exportSource";

/**
 * Ask for the files of one model, at rest or with one clip.
 *
 * The request follows from the input: every feature the model has is required,
 * and only the conversions that a binary32 file with linear keys cannot avoid
 * are allowed. Their residuals are bounded. Nothing limits the size.
 *
 * @todo Waits for `AutoMovieExport.write` of `exchange`, which takes models,
 *   clips and a format and fills in the same values. Then it replaces this
 *   function and `deliverExport`.
 */
export function modelExport(props: modelExport.IProps): AutoMovieExport.IProps {
  const { model, clip }: modelExport.IProps = props;
  const revision: string = clip?.id ?? model.id;
  const meshes: IAutoMovieMesh[] = model.parts.flatMap(
    ({ geometry }: IAutoMovieModelPart): IAutoMovieMesh[] =>
      geometry.type === "mesh" ? [geometry.mesh] : [],
  );
  const skinned: boolean = meshes.some(
    ({ skin, partSkin }: IAutoMovieMesh): boolean => Boolean(skin ?? partSkin),
  );
  const required: AutoMovieExportFeature[] = ["geometry"];
  if (model.materials.length) required.push("material");
  if (model.images?.length) required.push("texture");
  if (skinned) required.push("skin", "influences");
  if (
    meshes.some(({ targets }: IAutoMovieMesh): boolean => Boolean(targets?.length))
  )
    required.push("morph");
  if (clip) required.push("animation", "timing");
  const allow: IAutoMovieExportOptions.IGrant[] = [
    { source: null, feature: "geometry", loss: "approximated" },
  ];
  if (skinned)
    allow.push({ source: null, feature: "skin", loss: "approximated" });
  if (
    model.skeleton?.bones.some(({ constraint }): boolean => constraint !== null)
  )
    allow.push({ source: null, feature: "driver", loss: "unsupported" });
  const budgets: IAutoMovieExportOptions.IBudget[] = [
    {
      feature: "geometry",
      metric: "position-m",
      maximum: 1e-6,
      coverage: "sampled",
    },
  ];
  if (clip) {
    allow.push(
      { source: null, feature: "animation", loss: "baked" },
      { source: null, feature: "animation", loss: "approximated" },
      { source: null, feature: "timing", loss: "approximated" },
    );
    budgets.push(
      {
        feature: "timing",
        metric: "time-s",
        maximum: binary32HalfStep(clip.duration),
        coverage: "sampled",
      },
      {
        feature: "animation",
        metric: "position-m",
        maximum: clip.accuracy.position,
        coverage: "sampled",
      },
      {
        feature: "animation",
        metric: "angle-rad",
        maximum: clip.accuracy.angle,
        coverage: "sampled",
      },
    );
  }
  return {
    request: {
      type: "model",
      model: model.id,
      revision,
      evaluation: clip
        ? {
            type: "clips",
            clips: [{ id: clip.id, start: 0, end: clip.duration }],
          }
        : { type: "rest" },
      target: {
        format: props.format,
        recipient: props.recipient,
        extensions: [],
        influences: 4,
      },
      required,
      allow,
      budgets,
      limits: {
        captureBytes: Number.MAX_SAFE_INTEGER,
        outputBytes: Number.MAX_SAFE_INTEGER,
        samples: Number.MAX_SAFE_INTEGER,
      },
      ...props.request,
    },
    source: exportSource({
      revision,
      models: [model],
      clips: clip ? [clip] : [],
      ...props.generation,
    }),
  };
}

/** What {@link modelExport} takes. */
export declare namespace modelExport {
  /** One model and the program that will read it. */
  export interface IProps {
    /** The model to write. */
    readonly model: IAutoMovieModel;
    /** Whether to write one binary file or a document with its buffers. */
    readonly format: "glb" | "gltf";
    /** Name and version of the program that reads the file. */
    readonly recipient: string;
    /** Omit for the model at rest. */
    readonly clip?: IMeasuredClip;
    /** Fields that the case itself is about. */
    readonly request?: Partial<Omit<IAutoMovieExportModel, "type" | "model">>;
    /** Fields of the source's generation that the case itself is about. */
    readonly generation?: Partial<IAutoMovieExportSource.IGeneration>;
  }

  /** A clip and the largest error of each of its channels. */
  export interface IMeasuredClip extends IAutoMovieExportSource.IClip {
    /** The largest error of a value read between two keys. */
    readonly accuracy: {
      /** Metres of one translation. */
      readonly position: number;
      /** Radians of one rotation. */
      readonly angle: number;
    };
  }
}

/** The largest distance in seconds from an instant in [0, span] to its nearest binary32 value. */
function binary32HalfStep(span: number): number {
  const exponent: number = Math.log2(span);
  const power: number = Math.floor(exponent);
  return 2 ** (Number.isInteger(exponent) ? power - 25 : power - 24);
}
