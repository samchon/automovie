import * as tf from "@tensorflow/tfjs-core";

import type { ITfliteStep } from "./ITfliteStep";

/**
 * TensorFlow.js calls for the operators of TensorFlow Lite, by the number of
 * the operator in the schema or by the name of a custom one.
 *
 * TensorFlow Lite stores a convolution kernel with its outputs first, and
 * TensorFlow.js wants them last. The custom operators are MediaPipe's
 * `max_pool_argmax`, `max_unpooling` and `transpose_conv_bias` in
 * https://github.com/google-ai-edge/mediapipe/tree/master/mediapipe/util/tflite/operations .
 * MediaPipe stores the place of a maximum inside its window and TensorFlow.js
 * the place inside the image, so only the unpooling here can read the places
 * that the pooling here found. The CPU backend keeps the first of equal maxima
 * in row order as MediaPipe's own kernel does, and WebGL may keep the last.
 *
 * @reference [MediaPipe](https://github.com/google-ai-edge/mediapipe): its three custom
 * operators
 */
export const TFLITE_KERNELS: Readonly<Record<string, (
  step: ITfliteStep,
) => tf.Tensor[]>> = {
  /** ADD */
  0: ({ inputs: [a, b], options }: ITfliteStep): tf.Tensor[] => [
    activate(tf.add(a!, b!), options.byte(0, 0)),
  ],
  /** AVERAGE_POOL_2D */
  1: ({ inputs: [x], options }: ITfliteStep): tf.Tensor[] => [
    activate(
      tf.avgPool(
        x as tf.Tensor4D,
        [options.int(4, 0), options.int(3, 0)],
        [options.int(2, 0), options.int(1, 0)],
        padding(options.byte(0, 0)),
      ),
      options.byte(5, 0),
    ),
  ],
  /** CONCATENATION */
  2: ({ inputs, options }: ITfliteStep): tf.Tensor[] => [
    activate(tf.concat(inputs, options.int(0, 0)), options.byte(1, 0)),
  ],
  /** CONV_2D */
  3: ({ inputs: [x, kernel, bias], options }: ITfliteStep): tf.Tensor[] => [
    activate(
      biased(
        tf.conv2d(
          x as tf.Tensor4D,
          tf.transpose(kernel as tf.Tensor4D, [1, 2, 3, 0]),
          [options.int(2, 0), options.int(1, 0)],
          padding(options.byte(0, 0)),
          "NHWC",
          [options.int(5, 1), options.int(4, 1)],
        ),
        bias,
      ),
      options.byte(3, 0),
    ),
  ],
  /** DEPTHWISE_CONV_2D */
  4: ({ inputs: [x, kernel, bias], options }: ITfliteStep): tf.Tensor[] => {
    const [, height, width, outputs] = kernel!.shape as [number, number, number, number];
    const channels: number = x!.shape[3]!;
    return [
      activate(
        biased(
          tf.depthwiseConv2d(
            x as tf.Tensor4D,
            tf.reshape(kernel!, [height, width, channels, outputs / channels]) as tf.Tensor4D,
            [options.int(2, 0), options.int(1, 0)],
            padding(options.byte(0, 0)),
            "NHWC",
            [options.int(6, 1), options.int(5, 1)],
          ),
          bias,
        ),
        options.byte(4, 0),
      ),
    ];
  },
  /** DEQUANTIZE of float16 values, which the reader has widened already. */
  6: ({ inputs: [x] }: ITfliteStep): tf.Tensor[] => [tf.clone(x!)],
  /** LOGISTIC */
  14: ({ inputs: [x] }: ITfliteStep): tf.Tensor[] => [tf.sigmoid(x!)],
  /** MAX_POOL_2D */
  17: ({ inputs: [x], options }: ITfliteStep): tf.Tensor[] => [
    activate(
      tf.maxPool(
        x as tf.Tensor4D,
        [options.int(4, 0), options.int(3, 0)],
        [options.int(2, 0), options.int(1, 0)],
        padding(options.byte(0, 0)),
      ),
      options.byte(5, 0),
    ),
  ],
  /** MUL */
  18: ({ inputs: [a, b], options }: ITfliteStep): tf.Tensor[] => [
    activate(tf.mul(a!, b!), options.byte(0, 0)),
  ],
  /** RELU */
  19: ({ inputs: [x] }: ITfliteStep): tf.Tensor[] => [tf.relu(x!)],
  /** RELU6 */
  21: ({ inputs: [x] }: ITfliteStep): tf.Tensor[] => [tf.relu6(x!)],
  /** RESHAPE */
  22: ({ inputs: [x], shapes: [shape] }: ITfliteStep): tf.Tensor[] => [tf.reshape(x!, shape!)],
  /** RESIZE_BILINEAR */
  23: ({ inputs: [x], shapes: [shape], options }: ITfliteStep): tf.Tensor[] => [
    tf.image.resizeBilinear(
      x as tf.Tensor4D,
      [shape![1]!, shape![2]!],
      options.byte(2, 0) !== 0,
      options.byte(3, 0) !== 0,
    ),
  ],
  /** SOFTMAX */
  25: ({ inputs: [x], options }: ITfliteStep): tf.Tensor[] => [
    tf.softmax(tf.mul(x!, options.float(0, 0))),
  ],
  /** PAD */
  34: ({ inputs: [x], constants: [, widths] }: ITfliteStep): tf.Tensor[] => {
    if (!widths)
      throw new Error("A padding that the graph computes is not supported");
    return [
      tf.pad(
        x!,
        x!.shape.map((_: number, axis: number): [number, number] => [
          widths[2 * axis]!,
          widths[2 * axis + 1]!,
        ]),
      ),
    ];
  },
  /** MEAN */
  40: (
    { inputs: [x], constants: [, axes], options }: ITfliteStep,
  ): tf.Tensor[] => {
    if (!axes)
      throw new Error("A mean over axes that the graph computes is not supported");
    return [tf.mean(x!, [...axes], options.byte(0, 0) !== 0)];
  },
  /** SUB */
  41: ({ inputs: [a, b], options }: ITfliteStep): tf.Tensor[] => [
    activate(tf.sub(a!, b!), options.byte(0, 0)),
  ],
  /** PRELU */
  54: ({ inputs: [x, slope] }: ITfliteStep): tf.Tensor[] => [tf.prelu(x!, slope!)],
  /** TRANSPOSE_CONV, whose first operand repeats the shape of the result. */
  67: (
    { inputs: [, kernel, x, bias], shapes: [shape], options }: ITfliteStep,
  ): tf.Tensor[] => [
    activate(
      biased(
        spread(x!, kernel!, shape!, [options.int(2, 0), options.int(1, 0)], padding(options.byte(0, 0))),
        bias,
      ),
      options.byte(3, 0),
    ),
  ],
  /** HARD_SWISH */
  117: ({ inputs: [x] }: ITfliteStep): tf.Tensor[] => [tf.div(tf.mul(x!, tf.relu6(tf.add(x!, 3))), 6)],
  Convolution2DTransposeBias: (
    { inputs: [x, kernel, bias], shapes: [shape], custom }: ITfliteStep,
  ): tf.Tensor[] => [
    biased(spread(x!, kernel!, shape!, [custom[2]!, custom[1]!], customPadding(custom[0]!)), bias),
  ],
  MaxPoolingWithArgmax2D: (
    { inputs: [x], custom }: ITfliteStep,
  ): tf.Tensor[] => {
    const pair: tf.NamedTensorMap = tf.maxPoolWithArgmax(
      x as tf.Tensor4D,
      [custom[4]!, custom[3]!],
      [custom[2]!, custom[1]!],
      customPadding(custom[0]!),
    );
    return [pair.result!, pair.indexes!];
  },
  MaxUnpooling2D: (
    { inputs: [x, places], shapes: [shape], custom }: ITfliteStep,
  ): tf.Tensor[] => {
    // Windows that overlap can name one pixel twice, and the scatter would add both.
    if (custom[1]! < custom[3]! || custom[2]! < custom[4]!)
      throw new Error("Unpooling from overlapping windows is not supported");
    const count: number = shape!.reduce((
      product: number,
      length: number,
    ): number => product * length, 1);
    return [
      tf.reshape(tf.scatterND(tf.reshape(places!, [-1, 1]), tf.reshape(x!, [-1]), [count]), shape!),
    ];
  },
};

/** `Padding` of the schema. */
function padding(code: number): "same" | "valid" {
  return code === 0 ? "same" : "valid";
}

/** `TfLitePadding` of the C structs that custom operators store. */
function customPadding(code: number): "same" | "valid" {
  if (code !== 1 && code !== 2)
    throw new Error(`Padding ${code} of a custom operator is not supported`);
  return code === 1 ? "same" : "valid";
}

/** `ActivationFunctionType` of the schema. */
function activate(x: tf.Tensor, code: number): tf.Tensor {
  switch (code) {
    case 0:
      return x;
    case 1:
      return tf.relu(x);
    case 2:
      return tf.clipByValue(x, -1, 1);
    case 3:
      return tf.relu6(x);
    case 4:
      return tf.tanh(x);
    default:
      throw new Error(
        `The fused activation ${code} of a TensorFlow Lite operator is not supported`,
      );
  }
}

function biased(x: tf.Tensor, bias: tf.Tensor | undefined): tf.Tensor {
  return bias === undefined ? x : tf.add(x, bias);
}

function spread(
  x: tf.Tensor,
  kernel: tf.Tensor,
  shape: number[],
  strides: [number, number],
  pad: "same" | "valid",
): tf.Tensor {
  return tf.conv2dTranspose(
    x as tf.Tensor4D,
    tf.transpose(kernel as tf.Tensor4D, [1, 2, 0, 3]),
    shape as [number, number, number, number],
    strides,
    pad,
  );
}
