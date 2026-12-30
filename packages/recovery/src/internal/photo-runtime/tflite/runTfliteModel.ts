import { dispose, tensor, tidy, type Tensor } from "@tensorflow/tfjs-core";

import { yieldPhotoTask } from "../photo-detector/yieldPhotoTask";
import type { ITfliteModel } from "./ITfliteModel";
import type { ITfliteTensor } from "./ITfliteTensor";
import { TFLITE_KERNELS } from "./TFLITE_KERNELS";

/**
 * Evaluate a TensorFlow Lite graph on the running TensorFlow.js backend.
 *
 * Each tensor is released after the last step that reads it.
 *
 * @param model The graph, whose operators all have a kernel.
 * @param inputs One tensor for each input of the graph; they stay the caller's.
 * @param signal Stop between kernels and release all intermediate tensors.
 * @returns The outputs of the graph, which the caller disposes of.
 */
export async function runTfliteModel(
  model: ITfliteModel,
  inputs: readonly Tensor[],
  signal: AbortSignal,
): Promise<Tensor[]> {
  signal.throwIfAborted();
  const last: Map<number, number> = new Map();
  for (const [index, step] of model.operators.entries())
    for (const id of [...step.inputs, ...step.outputs]) last.set(id, index);
  for (const id of [...model.inputs, ...model.outputs]) last.delete(id);

  const values: Map<number, Tensor> = new Map(
    model.inputs.map((id: number, i: number): [number, Tensor] => [id, inputs[i]!]),
  );
  function read(id: number): Tensor {
    const known: Tensor | undefined = values.get(id);
    if (known !== undefined) return known;
    const { shape, values: stored }: ITfliteTensor = model.tensors[id]!;
    if (stored === null)
      throw new Error(`Tensor ${id} of the TensorFlow Lite model is read before it is computed`);
    const made: Tensor = tensor(stored, shape, stored instanceof Int32Array ? "int32" : "float32");
    values.set(id, made);
    return made;
  }
  // A TensorFlow tidy scope must remain synchronous. Keep each kernel in its own scope.
  try {
    for (const [index, step] of model.operators.entries()) {
      if (index > 0) await yieldPhotoTask(signal);
      const present: number[] = step.inputs.filter((id: number): boolean => id >= 0);
      const operands: Tensor[] = present.map(read);
      const results: Tensor[] = tidy((): Tensor[] =>
        TFLITE_KERNELS[step.name || step.code]!({
          inputs: operands,
          constants: present.map((id: number): ITfliteTensor["values"] => model.tensors[id]!.values),
          shapes: step.outputs.map((id: number): number[] => model.tensors[id]!.shape),
          options: step.options,
          custom: step.custom,
        }),
      );
      for (const [i, id] of step.outputs.entries()) values.set(id, results[i]!);
      for (const id of new Set([...present, ...step.outputs]))
        if (last.get(id) === index) {
          dispose(values.get(id)!);
          values.delete(id);
        }
    }
    const outputs: Tensor[] = model.outputs.map(read);
    for (const id of model.outputs) values.delete(id);
    return outputs;
  } finally {
    for (const id of model.inputs) values.delete(id);
    for (const remaining of values.values()) dispose(remaining);
  }
}
