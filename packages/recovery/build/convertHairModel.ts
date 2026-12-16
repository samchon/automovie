import type { IHairPlan } from "../src/internal/photo-runtime/photo-hair/IHairPlan";
import { HAIR_MODEL } from "../src/internal/photo-runtime/photo-hair/HAIR_MODEL";
import { verifyPhotoModelFile } from "../src/internal/photo-runtime/photo-model/verifyPhotoModelFile";

/**
 * Lower only the pinned MediaPipe float32 HairSegmenter v1 FlatBuffer.
 * TensorFlow Lite schema.fbs orders each table's fields by declaration.
 * Convolutions have symmetric strides and dilations, no fused activations
 * and unit depth multiplier. The custom pool and transpose kernels stride
 * by two. Recheck these properties before accepting any other source.
 */
export async function convertHairModel(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  if (!await verifyPhotoModelFile(HAIR_MODEL, bytes)) throw new Error("Unexpected hair graph.");
  const data = new DataView(bytes);
  function int(at: number): number {
    return data.getInt32(at, true);
  }
  function target(at: number): number {
    return at + int(at);
  }
  function field(table: number, index: number): number {
    const vtable: number = table - int(table);
    const entry: number = 4 + index * 2;
    const offset: number = entry < data.getUint16(vtable, true) ? data.getUint16(vtable + entry, true) : 0;
    return offset ? table + offset : 0;
  }
  function scalar(table: number, index: number, fallback: number = 0): number {
    const at: number = field(table, index);
    return at ? int(at) : fallback;
  }
  function vector(table: number, index: number, read: (at: number) => number = int): number[] {
    const at: number = target(field(table, index));
    return Array.from({ length: int(at) }, (_, i): number => read(at + 4 + 4 * i));
  }
  const model: number = int(0);
  const codes: number[] = vector(model, 1, target);
  const graph: number = vector(model, 2, target)[0]!;
  const buffers: number[] = vector(model, 4, target);
  const tensors: number[] = vector(graph, 0, target);
  const plan: IHairPlan = {
    input: vector(graph, 1)[0]!, output: vector(graph, 2)[0]!, constants: [], steps: [],
  };
  const weights: number[] = [];
  const last = new Map<number, number>();
  for (const layer of vector(graph, 3, target)) {
    const code: number = codes[scalar(layer, 0)]!;
    const inputs: number[] = vector(layer, 1);
    const outputs: number[] = vector(layer, 2);
    const step = { inputs, outputs, release: [] };
    const legacy: number = field(code, 0);
    const op: number = scalar(code, 3, legacy ? data.getUint8(legacy) : 0);
    const options: number = field(layer, 4) ? target(field(layer, 4)) : 0;
    const custom: number = field(code, 1) ? target(field(code, 1)) : 0;
    const name: string = custom ? new TextDecoder().decode(new Uint8Array(bytes, custom + 4, int(custom))) : "";
    for (const id of inputs) {
      const tensor: number = tensors[id]!;
      const source: number = scalar(tensor, 2);
      if (source && !last.has(id)) {
        const block: number = target(field(buffers[source]!, 0));
        const values = new Float32Array(bytes, block + 4, int(block) / 4);
        const shape: number[] = vector(tensor, 0);
        const offset: number = weights.length;
        if (shape.length === 4) {
          // OHWI -> HWIO for convolution and HWOI for its transpose.
          // Depthwise 1HWI is already in HWIM order for multiplier one.
          const [out, h, w, channels] = shape as [number, number, number, number];
          const transpose: boolean = name === "Convolution2DTransposeBias";
          for (let k = 0; k < h * w; ++k)
            for (let j = 0; j < out * channels; ++j) {
              const o: number = transpose ? Math.floor(j / channels) : j % out;
              const c: number = transpose ? j % channels : Math.floor(j / out);
              weights.push(values[(o * h * w + k) * channels + c]!);
            }
          plan.constants.push({ id, offset, shape: transpose ? [h, w, out, channels] : [h, w, channels, out] });
        } else {
          for (const value of values) weights.push(value);
          plan.constants.push({ id, offset, shape });
        }
      }
      last.set(id, plan.steps.length);
    }
    if (op === 3 || op === 4)
      plan.steps.push({
        ...step, type: op === 3 ? "conv" : "depthwise",
        stride: scalar(options, 1), dilation: scalar(options, op === 3 ? 4 : 5, 1),
        padding: field(options, 0) ? "valid" : "same",
      });
    else if (op === 54) plan.steps.push({ ...step, type: "prelu" });
    else if (op === 0) plan.steps.push({ ...step, type: "add" });
    else if (op === 2) plan.steps.push({ ...step, type: "concat" });
    else if (name === "MaxPoolingWithArgmax2D") plan.steps.push({ ...step, type: "pool" });
    else if (name === "MaxUnpooling2D" || name === "Convolution2DTransposeBias")
      plan.steps.push({
        ...step, type: name === "MaxUnpooling2D" ? "unpool" : "transpose",
        shape: vector(tensors[outputs[0]!]!, 0) as [number, number, number, number],
      });
    else throw new Error("Unsupported hair operator.");
  }
  for (const [id, step] of last) plan.steps[step]!.release.push(id);
  const json: Uint8Array = new TextEncoder().encode(JSON.stringify(plan));
  const start: number = 4 + 4 * Math.ceil(json.length / 4);
  const result = new ArrayBuffer(start + 4 * weights.length);
  const view = new DataView(result);
  view.setUint32(0, json.length, true);
  new Uint8Array(result, 4, json.length).set(json);
  for (const [index, value] of weights.entries()) view.setFloat32(start + 4 * index, value, true);
  return result;
}
