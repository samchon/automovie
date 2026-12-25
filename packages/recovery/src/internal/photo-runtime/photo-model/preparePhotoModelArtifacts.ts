import { io } from "@tensorflow/tfjs-core";

import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";

/**
 * Assemble a TensorFlow.js graph model from its verified files.
 *
 * The topology is the one JSON file. TF.js's own `getModelArtifactsForJSON`
 * reads its topology, signature and format fields, so named outputs such as
 * BlazePose's `activation_segmentation` keep resolving through the signature.
 * The weight shards follow the manifest inside that file. A shard the
 * manifest names without a pinned file, or a pinned file it does not name,
 * refuses the graph.
 *
 * @reference [TensorFlow.js](https://github.com/tensorflow/tfjs): the fields of a model
 * file
 * @param files The verified files, in any order.
 * @returns The artifacts, ready for `io.fromMemory`.
 * @throws {Error} When the topology is absent, doubled or no JSON object, or
 * its manifest and the files name different shards.
 */
export async function preparePhotoModelArtifacts(
  files: readonly IPhotoEngineFile[],
): Promise<io.ModelArtifacts> {
  const topologies: IPhotoEngineFile[] = files.filter(isTopology);
  if (topologies.length !== 1)
    throw new Error(
      `A TensorFlow.js graph has one JSON topology, and this one has ${topologies.length}`,
    );
  const json: io.ModelJSON = JSON.parse(
    new TextDecoder().decode(topologies[0]!.bytes),
  );
  const named: string[] = json.weightsManifest.flatMap(
    (group: io.WeightsManifestConfig[number]): string[] => group.paths,
  );
  const shards: Map<string, ArrayBuffer> = new Map(
    files
      .filter((file: IPhotoEngineFile): boolean => !isTopology(file))
      .map((file: IPhotoEngineFile): [string, ArrayBuffer] => [file.name, file.bytes]),
  );
  const weights: ArrayBuffer[] = [];
  for (const name of named) {
    const bytes: ArrayBuffer | undefined = shards.get(name);
    if (bytes === undefined)
      throw new Error(`The weight manifest names ${name}, which no pinned file holds`);
    weights.push(bytes);
    shards.delete(name);
  }
  if (shards.size > 0)
    throw new Error(
      `The weight manifest does not name ${[...shards.keys()].join(", ")}`,
    );
  return io.getModelArtifactsForJSON(
    json,
    async (
      manifest: io.WeightsManifestConfig,
    ): Promise<[io.WeightsManifestEntry[], io.WeightData]> => [
      io.getWeightSpecs(manifest),
      weights,
    ],
  );
}

function isTopology(file: IPhotoEngineFile): boolean {
  return file.name.endsWith(".json");
}
