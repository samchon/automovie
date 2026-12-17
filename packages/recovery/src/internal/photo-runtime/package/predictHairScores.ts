import "@tensorflow/tfjs-backend-cpu";
import * as tf from "@tensorflow/tfjs-core";

import type { IHairPlan } from "../photo-hair/IHairPlan";

/**
 * Evaluate the verified MediaPipe plan in a worker. The original custom
 * kernels are in mediapipe/util/tflite/operations/{max_pool_argmax,
 * max_unpooling,transpose_conv_bias}.cc (Google, Apache-2.0). Their 2x2
 * nonoverlapping windows have a single winning pixel per channel. TFJS
 * returns its absolute NHWC index instead of a local offset, so scatter
 * directly. The MediaPipe reference kernel and TFJS CPU scan rows first,
 * keeping the first maximum. XNNPACK can scan columns first. TFJS WebGL
 * uses >=, so it can choose the last maximum instead.
 */
export function predictHairScores(
  model: ArrayBuffer,
  pixels: Float32Array,
): tf.Tensor {
  const length: number = new DataView(model).getUint32(0, true);
  const plan: IHairPlan = JSON.parse(
    new TextDecoder().decode(new Uint8Array(model, 4, length)),
  );
  const offset: number = 4 + 4 * Math.ceil(length / 4);
  return tf.tidy(() => {
    const values = new Map<number, tf.Tensor>();
    values.set(plan.input, tf.tensor4d(pixels, [1, 512, 512, 4]));
    for (const weight of plan.constants) {
      const count: number = weight.shape.reduce(
        (a: number, b: number): number => a * b,
        1,
      );
      const data = new Float32Array(model, offset + weight.offset * 4, count);
      values.set(weight.id, tf.tensor(data, weight.shape));
    }
    for (const step of plan.steps) {
      const input = values.get(step.inputs[0]!)! as tf.Tensor4D;
      const other = values.get(step.inputs[1]!)!;
      const filter = other as tf.Tensor4D;
      const out: number = step.outputs[0]!;
      const bias = values.get(step.inputs[2]!)!;
      switch (step.type) {
        case "conv":
          values.set(
            out,
            tf.tidy(() =>
              tf.add(
                tf.conv2d(
                  input,
                  filter,
                  step.stride,
                  step.padding,
                  "NHWC",
                  step.dilation,
                ),
                bias,
              ),
            ),
          );
          break;
        case "depthwise":
          values.set(
            out,
            tf.tidy(() =>
              tf.add(
                tf.depthwiseConv2d(
                  input,
                  filter,
                  step.stride,
                  step.padding,
                  "NHWC",
                  step.dilation,
                ),
                bias,
              ),
            ),
          );
          break;
        case "transpose":
          values.set(
            out,
            tf.tidy(() =>
              tf.add(
                tf.conv2dTranspose(input, filter, step.shape, 2, "same"),
                bias,
              ),
            ),
          );
          break;
        case "prelu":
          values.set(out, tf.prelu(input, other));
          break;
        case "add":
          values.set(out, tf.add(input, other));
          break;
        case "concat":
          values.set(out, tf.concat([input, other], 3));
          break;
        case "pool": {
          const pair = tf.maxPoolWithArgmax(input, 2, 2, "valid");
          values.set(out, pair.result!);
          values.set(step.outputs[1]!, pair.indexes!);
          break;
        }
        case "unpool":
          values.set(
            out,
            tf.tidy(() => {
              const [, h, w, c] = step.shape;
              const indices = tf.reshape(other, [-1, 1]);
              return tf.reshape(
                tf.scatterND(indices, tf.reshape(input, [-1]), [h * w * c]),
                step.shape,
              );
            }),
          );
          break;
      }
      for (const id of step.release) {
        values.get(id)!.dispose();
        values.delete(id);
      }
    }
    return values.get(plan.output)!;
  });
}
