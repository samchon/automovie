import { io } from "@tensorflow/tfjs-core";

import type { IPhotoModelGraph } from "./IPhotoModelGraph";

/**
 * Assemble a graph model from its verified `model.json` and shards.
 *
 * TF.js's own `getModelArtifactsForJSON` reads the topology, signature and
 * format fields, so named outputs such as BlazePose's
 * `activation_segmentation` keep resolving through the signature. The weight
 * manifest must name exactly the pinned shards in their order; a different
 * manifest would read weights the pins never checked.
 *
 * @param graph The pinned graph.
 * @param topology The verified `model.json` bytes.
 * @param shards The verified shard bytes in `graph.shards` order.
 * @returns The artifacts, ready for `io.fromMemory`.
 * @throws {Error} When `model.json` is no JSON object or its manifest names other shards.
 */
export async function preparePhotoModelArtifacts(
  graph: IPhotoModelGraph,
  topology: ArrayBuffer,
  shards: ArrayBuffer[],
): Promise<io.ModelArtifacts> {
  const json: io.ModelJSON = JSON.parse(new TextDecoder().decode(topology));
  const named: string[] = json.weightsManifest.flatMap(
    (group: io.WeightsManifestConfig[number]): string[] => group.paths,
  );
  if (
    named.length !== graph.shards.length ||
    named.some((path: string, i: number): boolean => path !== graph.shards[i]!.name)
  )
    throw new Error(
      `The ${graph.folder} manifest names shards other than the pinned ones`,
    );
  return io.getModelArtifactsForJSON(
    json,
    async (
      manifest: io.WeightsManifestConfig,
    ): Promise<[io.WeightsManifestEntry[], io.WeightData]> => [
      io.getWeightSpecs(manifest),
      shards,
    ],
  );
}
