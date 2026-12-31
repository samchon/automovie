import { AutoMovieGeometryMath } from "@automovie/geometry";
import { dispose, tensor, type Tensor } from "@tensorflow/tfjs-core";

import type { IPhotoDetectorFailure } from "../../../photo/runtime/structures/IPhotoDetectorFailure";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEngineRequest } from "../../../photo/runtime/structures/IPhotoEngineRequest";
import type { IPhotoEngineSession } from "../../../photo/runtime/structures/IPhotoEngineSession";
import { yieldPhotoTask } from "../photo-detector/yieldPhotoTask";
import type { IPhotoLetterbox } from "../photo-segment/IPhotoLetterbox";
import { drawPhotoLetterbox } from "../photo-segment/drawPhotoLetterbox";
import { fitPhotoLetterbox } from "../photo-segment/fitPhotoLetterbox";
import { samplePhotoGrid } from "../photo-segment/samplePhotoGrid";
import type { ITfliteModel } from "../tflite/ITfliteModel";
import { checkTfliteModel } from "../tflite/checkTfliteModel";
import { readTfliteModel } from "../tflite/readTfliteModel";
import { runTfliteModel } from "../tflite/runTfliteModel";
import { readPhotoEngineOptions } from "./readPhotoEngineOptions";
import { startTensorBackend } from "./startTensorBackend";

/**
 * Any image segmenter stored as a TensorFlow Lite file.
 *
 * The graph `model` holds the one file. It takes one image, channels last, and
 * answers with a grid of one value per class, or of one value for a model
 * that knows only a foreground. The size of the image and the number of classes
 * come from the file. The photo is placed whole inside the image without
 * stretching, and channels after the third, such as the mask of an earlier video
 * frame, are 0. Each class becomes an instance with a mask over the photo.
 *
 * Options: `black` and `white`, the input values of colour bytes 0 and 255, 0
 * and 1 unless stated, and `probabilities` for a file whose own last step
 * already turns scores into probabilities.
 */
export const TFLITE_SEGMENTER_ENGINE: IPhotoEngine = {
  async open(
    request: IPhotoEngineRequest,
    signal: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoEngineSession>> {
    const refused: IPhotoDetectorFailure | null = await startTensorBackend(request.backend);
    if (refused !== null) return refused;
    signal.throwIfAborted();
    const options: Options = readPhotoEngineOptions(request.options, {
      black: 0,
      white: 1,
      probabilities: false,
    });
    let model: ITfliteModel;
    try {
      const files: IPhotoEngineFile[] | undefined = request.files.model;
      if (files?.length !== 1)
        throw new Error("The graph model needs exactly one file");
      model = readTfliteModel(files[0]!.bytes);
      checkTfliteModel(model);
      checkShapes(model);
    } catch (error: unknown) {
      return {
        success: false,
        reason: "model",
        message: error instanceof Error ? error.message : "The graph could not be read",
      };
    }
    return {
      success: true,
      value: {
        async detect(
          image: ImageData,
        ): Promise<IPhotoDetectorResult<IPhotoEngineInstance[]>> {
          const stopped: IPhotoDetectorFailure | null = await startTensorBackend(request.backend);
          if (stopped !== null) return stopped;
          return { success: true, value: await segment(model, image, options, signal) };
        },
        // Every tensor lives only as long as one photo.
        close: (): void => {},
      },
    };
  },
};

type Options = { black: number; white: number; probabilities: boolean };

function checkShapes(model: ITfliteModel): void {
  const [input] = model.inputs,
    [output] = model.outputs;
  const read: number[] = input === undefined ? [] : model.tensors[input]!.shape;
  const answer: number[] = output === undefined
    ? []
    : model.tensors[output]!.shape;
  if (
    model.inputs.length !== 1 ||
    read.length !== 4 ||
    read[0] !== 1 ||
    read[3]! < 3
  )
    throw new Error(`A segmenter takes one image [1, height, width, 3 or more], not [${read.join(", ")}]`);
  if (model.outputs.length !== 1 || answer.length !== 4 || answer[0] !== 1)
    throw new Error(`A segmenter answers with one grid [1, height, width, classes], not [${answer.join(", ")}]`);
}

async function segment(
  model: ITfliteModel,
  image: ImageData,
  { black, white, probabilities }: Options,
  signal: AbortSignal,
): Promise<IPhotoEngineInstance[]> {
  const shape: number[] = model.tensors[model.inputs[0]!]!.shape;
  const box: IPhotoLetterbox = fitPhotoLetterbox(image, {
    width: shape[2]!,
    height: shape[1]!,
  });
  const pixels: Float32Array = drawPhotoLetterbox(
    image,
    box,
    shape[3]!,
    (byte: number): number => black + ((white - black) * byte) / 255,
  );
  const input: Tensor = tensor(pixels, shape);
  let output: Tensor;
  try {
    output = (await runTfliteModel(model, [input], signal))[0]!;
  } finally {
    dispose(input);
  }
  let scores: Float32Array;
  try {
    scores = Float32Array.from(await output.data());
  } finally {
    dispose(output);
  }
  await yieldPhotoTask(signal);
  const [, rows, columns, channels] = output.shape as [number, number, number, number];
  const masks: Float32Array<ArrayBuffer>[] = Array.from(
    { length: Math.max(2, channels) },
    (): Float32Array<ArrayBuffer> => new Float32Array(
      image.width * image.height,
    ),
  );
  const values: number[] = new Array<number>(channels).fill(0);
  for (let y: number = 0; y < image.height; ++y)
    for (let x: number = 0; x < image.width; ++x) {
      const u: number = (((x +
        0.5) * box.scale +
        box.left) *
        columns) /
        box.width;
      const v: number = (((y + 0.5) * box.scale + box.top) * rows) / box.height;
      for (let c: number = 0; c < channels; ++c)
        values[c] = samplePhotoGrid(scores, columns, rows, channels, c, u, v);
      const shares: number[] = probabilities
        ? complete(values)
        : softmax(channels === 1 ? [0, values[0]!] : values);
      for (const [c, mask] of masks.entries())
        mask[y * image.width +
        x] =
        shares[c]!;
    }
  return masks.map(
    (mask: Float32Array<ArrayBuffer>): IPhotoEngineInstance => ({
      score: null,
      points: [],
      mask: { width: image.width, height: image.height, probabilities: mask },
    }),
  );
}

/** A single probability is that of the foreground, and the background has the rest. */
function complete(values: number[]): number[] {
  return values.length === 1 ? [1 - values[0]!, values[0]!] : values;
}

/** Probabilities of raw scores. A single score against 0 gives its sigmoid. */
function softmax(values: number[]): number[] {
  const greatest: number = Math.max(...values);
  const powers: number[] = values.map((value: number): number =>
    AutoMovieGeometryMath.exp(value - greatest),
  );
  const sum: number = powers.reduce((a: number, b: number): number => a + b, 0);
  return powers.map((power: number): number => power / sum);
}
