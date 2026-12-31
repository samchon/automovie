import "@tensorflow/tfjs-backend-cpu";
import { memory, setBackend, tensor, type Tensor } from "@tensorflow/tfjs-core";
import assert from "node:assert/strict";
import { beforeAll, describe, it } from "vitest";

import type { ITfliteFixtureOperator } from "../../test/ITfliteFixtureOperator";
import type { ITfliteFixtureTensor } from "../../test/ITfliteFixtureTensor";
import { encodeTfliteModel } from "../../test/encodeTfliteModel";
import type { ITfliteModel } from "./ITfliteModel";
import { checkTfliteModel } from "./checkTfliteModel";
import { readTfliteModel } from "./readTfliteModel";
import { runTfliteModel } from "./runTfliteModel";

/** Run a chain whose tensor 0 is the input and whose last tensor is the output. */
async function run(values: number[], tensors: ITfliteFixtureTensor[], operators: ITfliteFixtureOperator[]): Promise<number[]> {
  const model: ITfliteModel = readTfliteModel(
    encodeTfliteModel({ tensors, operators, inputs: [0], outputs: [tensors.length - 1] }),
  );
  checkTfliteModel(model);
  const input: Tensor = tensor(values, tensors[0]!.shape);
  const before: number = memory().numTensors;
  const [output] = await runTfliteModel(model, [input], new AbortController().signal);
  assert.equal(memory().numTensors, before + 1);
  assert.deepEqual(output!.shape, tensors.at(-1)!.shape);
  const read: number[] = [...output!.dataSync()];
  output!.dispose();
  input.dispose();
  return read;
}

describe("runTfliteModel", () => {
  beforeAll(async (): Promise<void> => {
    await setBackend("cpu");
  });

  it("releases intermediates and preserves the caller's tensor on cancellation between kernels", async () => {
    const model = readTfliteModel(encodeTfliteModel({
      tensors: [{ shape: [1] }, { shape: [1] }, { shape: [1] }],
      operators: [{ type: 19, inputs: [0], outputs: [1] }, { type: 21, inputs: [1], outputs: [2] }],
      inputs: [0], outputs: [2],
    }));
    const input = tensor([9]);
    const before = memory().numTensors;
    const request = new AbortController();
    let live = 0;
    setTimeout(() => {
      live = memory().numTensors;
      request.abort(new Error("cancelled"));
    }, 0);
    try {
      await assert.rejects(async () => {
        const outputs = await runTfliteModel(model, [input], request.signal);
        for (const output of outputs) output.dispose();
      }, /cancelled/u);
      assert.equal(live, before + 1);
      assert.equal(memory().numTensors, before);
      assert.deepEqual([...input.dataSync()], [9]);
    } finally {
      input.dispose();
    }
  });

  it("convolves with the stored order of the kernel, separate strides, a bias and a fused activation", async () => {
    // Two outputs over a window of one row and two columns: a - b and 10 a.
    const result: number[] = await run(
      [1, 2, 3, 5, 4, 3, 2, 0],
      [
        { shape: [1, 2, 4, 1] },
        { shape: [2, 1, 2, 1], data: Float32Array.of(1, -1, 10, 0) },
        { shape: [2], data: Float32Array.of(0, 1) },
        { shape: [1, 2, 2, 2] },
      ],
      [{ type: 3, inputs: [0, 1, 2], outputs: [3], options: { 0: { byte: 1 }, 1: 2, 2: 1, 3: { byte: 1 } } }],
    );
    assert.deepEqual(result, [0, 11, 0, 31, 1, 41, 2, 21]);
  });

  it("applies one depthwise kernel to each channel without a bias", async () => {
    const result: number[] = await run(
      [1, 10, 2, 20, 3, 30, 4, 40],
      [
        { shape: [1, 2, 2, 2] },
        { shape: [1, 2, 1, 2], data: Float32Array.of(1, 0, 0, 1) },
        { shape: [1, 1, 2, 2] },
      ],
      [{ type: 4, inputs: [0, 1, -1], outputs: [2], options: { 0: { byte: 1 }, 1: 1, 2: 1, 3: 1 } }],
    );
    assert.deepEqual(result, [1, 30, 2, 40]);
  });

  it("spreads values with the transposed kernels of the builtin and the custom operator", async () => {
    const kernel: ITfliteFixtureTensor = { shape: [1, 2, 2, 1], data: Float32Array.of(1, 2, 3, 4) };
    const expected: number[] = [1, 2, 10, 20, 3, 4, 30, 40];
    assert.deepEqual(
      await run(
        [1, 10],
        [
          { shape: [1, 1, 2, 1] },
          { shape: [4], data: Int32Array.of(1, 2, 4, 1) },
          kernel,
          { shape: [1, 2, 4, 1] },
        ],
        [{ type: 67, inputs: [1, 2, 0], outputs: [3], options: { 1: 2, 2: 2 } }],
      ),
      expected,
    );
    assert.deepEqual(
      await run(
        [1, 10],
        [{ shape: [1, 1, 2, 1] }, kernel, { shape: [1], data: Float32Array.of(5) }, { shape: [1, 2, 4, 1] }],
        [{ type: "Convolution2DTransposeBias", inputs: [0, 1, 2], outputs: [3], custom: [1, 2, 2] }],
      ),
      expected.map((value: number): number => value + 5),
    );
  });

  it("returns maxima to where the pooling found them", async () => {
    const pool: number[] = [1, 2, 2, 2, 2];
    assert.deepEqual(
      await run(
        [1, 5, 2, 2, 3, 4, 2, 9],
        [{ shape: [1, 2, 4, 1] }, { shape: [1, 1, 2, 1] }, { shape: [1, 1, 2, 1] }, { shape: [1, 2, 4, 1] }],
        [
          { type: "MaxPoolingWithArgmax2D", inputs: [0], outputs: [1, 2], custom: pool },
          { type: "MaxUnpooling2D", inputs: [1, 2], outputs: [3], custom: pool },
        ],
      ),
      [0, 5, 0, 0, 0, 0, 0, 9],
    );
  });

  it("widens half precision values and pads and averages over stored axes", async () => {
    // 0x3e00 is 1.5, 0xc000 is -2 and 0x0001 the least positive number.
    const result: number[] = await run(
      [1, 1, 1],
      [
        { shape: [1, 1, 1, 3] },
        { shape: [3], data: Uint16Array.of(0x3e00, 0xc000, 0x0001) },
        { shape: [3] },
        { shape: [1, 1, 1, 3] },
        { shape: [4, 2], data: Int32Array.of(0, 0, 1, 0, 0, 0, 0, 0) },
        { shape: [1, 2, 1, 3] },
        { shape: [2], data: Int32Array.of(1, 2) },
        { shape: [1, 3] },
      ],
      [
        { type: 6, inputs: [1], outputs: [2] },
        { type: 18, inputs: [0, 2], outputs: [3] },
        { type: 34, inputs: [3, 4], outputs: [5] },
        { type: 40, inputs: [5, 6], outputs: [7] },
      ],
    );
    assert.deepEqual(result, [0.75, -1, 2 ** -25]);
  });

  it("refuses another file, quantized values and unknown operators by name", () => {
    assert.throws(() => readTfliteModel(new ArrayBuffer(32)), /no TensorFlow Lite model/);
    const tensors: ITfliteFixtureTensor[] = [{ shape: [1] }, { shape: [1] }];
    assert.throws(
      () => readTfliteModel(encodeTfliteModel({
        tensors: [...tensors, { shape: [1], data: Int8Array.of(3) }], inputs: [0], outputs: [1], operators: [],
      })),
      /Tensor 2 .* stores type 9/,
    );
    const model: ITfliteModel = readTfliteModel(encodeTfliteModel({
      tensors, inputs: [0], outputs: [1],
      operators: [
        { type: 130, inputs: [0], outputs: [1] },
        { type: "Landmarks2TransformMatrix", inputs: [0], outputs: [1] },
      ],
    }));
    assert.throws(() => checkTfliteModel(model), /builtin 130, Landmarks2TransformMatrix/);
  });
});
