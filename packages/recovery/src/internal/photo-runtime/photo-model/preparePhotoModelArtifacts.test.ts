import "@tensorflow/tfjs-backend-cpu";

import { type GraphModel, loadGraphModel } from "@tensorflow/tfjs-converter";
import { io, setBackend, type Tensor, tensor1d } from "@tensorflow/tfjs-core";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";
import { preparePhotoModelArtifacts } from "./preparePhotoModelArtifacts";

const SHARDS: IPhotoEngineFile[] = [
  { name: "group1-shard1of2.bin", bytes: floats([3, 5]) },
  { name: "group1-shard2of2.bin", bytes: floats([7, 11]) },
];

/** y = x·w and z = y + b over two floats, outputs named only by the signature. */
function model(paths: string[]): ArrayBuffer {
  const vector: { dim: { size: string }[] } = { dim: [{ size: "2" }] };
  const json: io.ModelJSON = {
    format: "graph-model",
    generatedBy: "test",
    convertedBy: "test",
    modelTopology: {
      node: [
        { name: "x", op: "Placeholder", attr: { dtype: { type: "DT_FLOAT" }, shape: { shape: vector } } },
        { name: "w", op: "Const", attr: { value: { tensor: { dtype: "DT_FLOAT", tensorShape: vector } }, dtype: { type: "DT_FLOAT" } } },
        { name: "b", op: "Const", attr: { value: { tensor: { dtype: "DT_FLOAT", tensorShape: vector } }, dtype: { type: "DT_FLOAT" } } },
        { name: "y", op: "Mul", input: ["x", "w"], attr: { T: { type: "DT_FLOAT" } } },
        { name: "z", op: "AddV2", input: ["y", "b"], attr: { T: { type: "DT_FLOAT" } } },
      ],
      versions: { producer: 1 },
    },
    signature: {
      inputs: { pixels: { name: "x:0", dtype: "DT_FLOAT", tensorShape: vector } },
      outputs: {
        scaled: { name: "y:0", dtype: "DT_FLOAT", tensorShape: vector },
        shifted: { name: "z:0", dtype: "DT_FLOAT", tensorShape: vector },
      },
    },
    weightsManifest: [
      {
        paths,
        weights: [
          { name: "w", shape: [2], dtype: "float32" },
          { name: "b", shape: [2], dtype: "float32" },
        ],
      },
    ],
  };
  return new TextEncoder().encode(JSON.stringify(json)).buffer as ArrayBuffer;
}

function floats(values: number[]): ArrayBuffer {
  return new Float32Array(values).buffer;
}

describe("preparePhotoModelArtifacts", () => {
  it("keeps the signature's output names and the manifest's order for files in any order", async () => {
    await setBackend("cpu");
    const topology: IPhotoEngineFile = {
      name: "graph.json", bytes: model(SHARDS.map(({ name }: IPhotoEngineFile): string => name)),
    };
    for (const files of [[topology, ...SHARDS], [SHARDS[1]!, topology, SHARDS[0]!]]) {
      const artifacts: io.ModelArtifacts = await preparePhotoModelArtifacts(files);
      const graph: GraphModel = await loadGraphModel(io.fromMemory(artifacts));
      const x: Tensor = tensor1d([1, 2]);
      const outputs: Tensor[] = graph.execute(x, ["scaled", "shifted"]) as Tensor[];
      // w = (3, 5) from the first shard and b = (7, 11) from the second:
      // x·w = (3, 10) and x·w + b = (10, 21).
      assert.deepEqual(Array.from(await outputs[0]!.data()), [3, 10]);
      assert.deepEqual(Array.from(await outputs[1]!.data()), [10, 21]);
      x.dispose();
      for (const output of outputs) output.dispose();
      graph.dispose();
    }
  });

  it("refuses a shard without a pin, a pin without a shard and a missing topology", async () => {
    for (const [paths, message] of [
      [["group1-shard1of2.bin"], /does not name group1-shard2of2\.bin/],
      [["group1-shard1of2.bin", "group1-shard2of2.bin", "extra.bin"], /names extra\.bin/],
    ] as const)
      await assert.rejects(
        preparePhotoModelArtifacts([{ name: "model.json", bytes: model([...paths]) }, ...SHARDS]),
        message,
      );
    await assert.rejects(preparePhotoModelArtifacts(SHARDS), /one JSON topology/);
  });
});
